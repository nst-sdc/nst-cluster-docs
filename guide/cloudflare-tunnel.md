# Cloudflare Tunnel

The Cloudflare Tunnel is how the cluster connects to the internet without a static public IP address.

## What problem it solves

Most campus networks do not give you a static public IP. Even if they do, you would need to configure NAT rules, firewall exceptions, and deal with the security implications of exposing a machine directly to the internet.

Cloudflare Tunnel flips this model. Instead of the internet connecting to you, your machine connects outward to Cloudflare. Cloudflare then proxies incoming requests back through that connection. The result:

- No static IP needed
- No port forwarding or NAT
- No firewall rules to open
- SSH, HTTP, and HTTPS all work through the same tunnel
- DDoS protection and Cloudflare's edge network for free

## How it works

1. The `cloudflared` daemon runs on nst-n1 as a systemd service
2. It establishes a persistent encrypted connection to Cloudflare's edge
3. When someone visits `status.nstsdc.org`, Cloudflare routes the request through the tunnel
4. `cloudflared` forwards it to the local service based on its ingress rules
5. The response goes back through the tunnel to the user

## Configuration

The tunnel is called `krushn-node1` and runs as the `cloudflared` systemd service on nst-n1.

Routing is split across two places:

| Where | What's configured |
|---|---|
| Cloudflare Zero Trust dashboard (tunnel public hostnames) | `*.nstsdc.org` → `http://localhost:80` (Traefik), `rancher.nstsdc.org` → `https://localhost:443` with No TLS Verify |
| `/etc/cloudflared/config.yml` on nst-n1 | SSH (`nst-n1.nstsdc.org` → `ssh://localhost:22`), the apex `nstsdc.org` / `www.nstsdc.org`, and the `http_status:404` catch-all |

The local file looks like this (credentials lines omitted):

```yaml
tunnel: krushn-node1

ingress:
  - hostname: "nst-n1.nstsdc.org"
    service: ssh://localhost:22

  # insert more application subdomains here
  # end application subdomains

  - hostname: nstsdc.org
    service: http://localhost:80
    originRequest:
      httpHostHeader: nstsdc.org

  - hostname: www.nstsdc.org
    service: http://localhost:80
    originRequest:
      httpHostHeader: www.nstsdc.org

  - service: http_status:404
```

If you're looking for why a subdomain routes the way it does, check the dashboard first: the wildcard route is not in this file.

### Ingress rule ordering matters

Cloudflare Tunnel evaluates ingress rules **top to bottom**. The first matching rule wins. This means:

- Exact hostnames (like the SSH endpoint) must come **before** wildcard rules
- If the wildcard HTTP rule appears first, SSH traffic gets routed to HTTP, causing `websocket: bad handshake` errors

This is a common mistake. If SSH breaks after a config change, check the rule ordering first.

### The catch-all rule

The last rule (`service: http_status:404`) is required. It tells cloudflared what to do with requests that do not match any hostname. Without it, cloudflared refuses to start.

## Files involved

| File | Purpose | Sensitive? |
|---|---|---|
| `/etc/cloudflared/config.yml` | Tunnel routing rules | No |
| `/etc/cloudflared/<UUID>.json` | Tunnel credentials | Yes |
| `/etc/cloudflared/cert.pem` | Cloudflare origin certificate | Yes |

The credentials file and certificate are generated during tunnel creation and should not be shared or committed to version control.

## Managing the tunnel

```bash
# Check if the tunnel is running
sudo systemctl status cloudflared

# View live logs
sudo journalctl -u cloudflared -f

# Restart after config change
sudo systemctl restart cloudflared

# Edit config
sudo nano /etc/cloudflared/config.yml
```

**Warning:** Restarting cloudflared while connected via SSH through the tunnel will break your session. This is expected — the tunnel goes down briefly during restart. Simply reconnect.

## DNS setup

Cloudflare DNS records are created using the `cloudflared` CLI:

```bash
sudo cloudflared tunnel route dns krushn-node1 "*.nstsdc.org"
sudo cloudflared tunnel route dns krushn-node1 "nst-n1.nstsdc.org"
```

This creates CNAME records in Cloudflare pointing to the tunnel. You only need to run these once per hostname or wildcard.

To verify DNS is working:

```bash
dig status.nstsdc.org +short
dig CNAME status.nstsdc.org
```

## Tutorial: Adding a new hostname to the tunnel

If you want to route a new hostname through the tunnel:

1. The wildcard `*.nstsdc.org` already covers any subdomain, so you usually do not need to touch the tunnel config or DNS at all.

2. Just create a Kubernetes Ingress with the desired hostname:
   ```yaml
   spec:
     rules:
       - host: myapp.nstsdc.org
         http:
           paths:
             - path: /
               pathType: Prefix
               backend:
                 service:
                   name: myapp
                   port:
                     number: 80
   ```

3. The wildcard DNS catches it, the tunnel forwards it to Traefik, and Traefik matches the Ingress rule. Done.

The only case where you need to change the tunnel is for a non-HTTP protocol (like SSH) or special origin settings (like No TLS Verify for Rancher).

## Origin certificate setup

When running `cloudflared tunnel route dns` commands as root, cloudflared needs access to the origin certificate. By default, it looks in the root user's home directory, not your user's.

If you see errors about a missing `cert.pem`:

```bash
sudo cp ~/.cloudflared/cert.pem /etc/cloudflared/cert.pem
sudo chown root:root /etc/cloudflared/cert.pem
sudo chmod 600 /etc/cloudflared/cert.pem
```

Then add `origincert: /etc/cloudflared/cert.pem` to the config file.
