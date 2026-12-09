# Helm Releases

Helm is the package manager for Kubernetes. These are the Helm releases currently installed on the cluster.

## Installed releases

As of 9 December 2026 (`helm list -A`):

| Release | Namespace | Chart | Status |
|---|---|---|---|
| traefik | kube-system | traefik-40.1.5 (Traefik 3.7) | deployed |
| traefik-crd | kube-system | traefik-crd-40.1.5 | deployed |
| cert-manager | cert-manager | cert-manager-v1.19.2 | deployed |
| rancher | cattle-system | rancher-2.15.2 | deployed |
| rancher-webhook | cattle-system | rancher-webhook-110.0.3 | deployed |
| system-upgrade-controller | cattle-system | system-upgrade-controller-110.0.0 | deployed |
| fleet | cattle-fleet-system | fleet-110.0.2 (Fleet 0.16.2) | deployed |
| fleet-crd | cattle-fleet-system | fleet-crd-110.0.2 | deployed |
| fleet-agent-local | cattle-fleet-local-system | fleet-agent-local | deployed |
| rancher-turtles | cattle-turtles-system | rancher-turtles-110.0.2 | pending-upgrade |
| sealed-secrets | kube-system | sealed-secrets-2.22.0 | deployed |
| my-headlamp | kube-system | headlamp-0.46.0 | deployed |
| longhorn | longhorn-system | longhorn-1.12.0 | failed (release record only; Longhorn itself is running) |
| gpu-operator | gpu-operator-resources | gpu-operator-v25.10.0 | deployed |
| hami | hami-system | hami-2.9.0 | deployed |
| keda | keda | keda-2.21.0 | deployed |
| http-add-on | keda | keda-add-ons-http-0.16.0 | deployed |
| kube-prometheus-stack | monitoring | kube-prometheus-stack-94.5.0 | deployed |
| loki | monitoring | loki-stack-2.10.3 | deployed |
| postgres-exporter | monitoring | prometheus-postgres-exporter-8.3.0 | deployed |
| zulip | zulip-demo | zulip-2.3.0 | deployed |
| opensource-tracker-k8s | opensource-tracker | opensource-tracker-k8s (git) | deployed |

## Useful Helm commands

```bash
# List all releases across all namespaces
helm list -A

# View details of a specific release
helm status <release-name> -n <namespace>

# View the values used for a release
helm get values <release-name> -n <namespace>

# View all values (including defaults)
helm get values <release-name> -n <namespace> --all

# View release history
helm history <release-name> -n <namespace>

# Upgrade a release
helm upgrade <release-name> <chart> -n <namespace> -f values.yaml

# Rollback to a previous revision
helm rollback <release-name> <revision> -n <namespace>
```

## Helm repositories

```bash
# List configured repos
helm repo list

# Update repos
helm repo update

# Search for charts
helm search repo <keyword>
```

Currently configured repositories:

| Repository | URL |
|---|---|
| jetstack | https://charts.jetstack.io |
| rancher-stable | https://releases.rancher.com/server-charts/stable |

## Notes

- Traefik and its CRDs are managed by K3s through auto-deploy manifests, not through manual Helm commands. Upgrading Traefik should be done by updating K3s, not by running `helm upgrade` directly.
- Rancher manages several sub-charts (fleet, webhook, turtles, system-upgrade-controller). These are installed and upgraded by Rancher automatically. Do not modify them independently.
