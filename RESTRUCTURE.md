# Cluster Restructure Plan

> [!WARNING]
> **Status: planned.** This is the plan for restructuring the cluster, written on **9 December 2026**. The first maintenance weekend is **Saturday 12 and Sunday 13 December 2026 (IST)**. Nothing on this page has been done yet. Update the checkboxes and the [decision log](#decision-log) as the work happens.

## Why we're doing this

Today, students and instructors share the same k3s nodes, and students who need to run OS-level experiments do it by logging into the nodes directly. That means a student experiment can take down an instructor workload or a production app, and anyone with a node login is one `sudo` away from the whole cluster.

The restructure separates three things that are mixed together today:

1. **Production apps** (instructor, club and student) run on k3s. Students deploy by connecting a GitHub repo, and never get raw Kubernetes access or node logins.
2. **Experiments** run in student VMs on a separate Proxmox cluster, where students get root inside their own VM and nothing else.
3. **GPU work** (Jupyter notebooks, AI jobs) stays on k3s, shared through HAMi slices, a notebook portal and a job queue.

## Target architecture

```mermaid
flowchart TB
    Internet((Internet)) --> CF[Cloudflare Tunnel<br/>on nst-n1]
    CF --> Traefik
    CF --> PVEUI[pve.nstsdc.org<br/>behind Cloudflare Access]

    subgraph K3S["k3s cluster (production + GPU)"]
        direction TB
        N1[nst-n1<br/>control plane, Traefik, Rancher]
        N3[nst-n3 / nst-n4<br/>small workers]
        N6[nst-n6 / nst-n7<br/>GPU + general workers]
        Traefik --> N3
        Traefik --> N6
        PaaS[Student deploy pipeline<br/>repo push → build → deploy] --> N3
        PaaS --> N6
        Hub[GPU notebook portal<br/>JupyterHub + HAMi] --> N6
        Kueue[Kueue job queues<br/>instructors first] --> N6
    end

    subgraph PVE["Proxmox VE cluster (student experiments)"]
        direction TB
        P8[nst-n8] --- P9[nst-n9] --- P10[nst-n10] --- P11[nst-n11]
        VMs[Per-student VMs / containers<br/>isolated network, CPU-only]
    end
    PVEUI --> PVE

    Students([Students]) -->|GitHub push| PaaS
    Students -->|browser console| PVEUI
    Students -->|notebooks| Hub
    Instructors([Instructors]) -->|kubectl / Rancher| N1
```

### Node layout

| Node | Today | After the restructure |
|---|---|---|
| nst-n1 (8c, 16 GB) | k3s control plane, jump host | Unchanged. Still the only public entry point. Student logins removed. |
| nst-n2 (4c, 8 GB) | NotReady since Oct 2026 | Krushn reinstalls it and rejoins it to k3s as a worker. |
| nst-n3, nst-n4 (4c, 8 GB) | k3s workers | k3s workers |
| nst-n5 (8 GB) | Unreachable, not in cluster | Unchanged (candidate spare / Proxmox 5th node later) |
| nst-n6, nst-n7 (24c, 64 GB, RTX PRO 4000) | GPU workers (nst-n6 tainted GPU-only) | GPU **and** general workers. They carry most of the production load. |
| nst-n8 to nst-n11 (i5-9500 6c, 8 GB, ~240 GB SSD) | k3s workers | **Proxmox VE cluster** for student VMs |

## Current state that shapes the plan

Snapshot from the cluster on 9 December 2026. Re-check these on the day.

- **nst-n8 to nst-n11 carry a lot.** They run about 80 pods, including stateful ones: `nst-events/nst-postgres-0`, `forgejo/forgejo-db-0`, `n8n/postgres-0`, two of the three `mongodb-class` members, the container registry, Zulip's RabbitMQ and Redis, cert-manager and KEDA. Their pods request about **16 CPU and 22 GiB of memory** in total.
- **The remaining workers can only absorb that if nst-n6 takes general workloads.** Free requestable capacity is roughly nst-n7 13 CPU / 40 GiB, nst-n6 24 CPU / 60 GiB, nst-n4 2 CPU / 5 GiB, nst-n3 almost none. nst-n6's `nvidia.com/gpu=reserved:NoSchedule` taint has to be relaxed.
- **Longhorn has nowhere to put replicas once n8 to n11 leave.** Longhorn scheduling is **disabled on nst-n6 and nst-n7**, and the Longhorn node object for nst-n6 is not Ready. Without changing that, only nst-n3 and nst-n4 could hold replicas, which can't satisfy 3-replica volumes. About 46 of the ~107 replicas sit on n8 to n11.
- **There is no Longhorn backup target.** The `default` BackupTarget has no URL. The two recurring jobs (Forgejo, nst-postgres) only take local snapshots, which die with the disks.
- **Several Longhorn volumes are degraded or faulted already** (2 faulted, ~17 degraded), partly because nst-n2 is down and still holds replicas.
- **local-path volumes are pinned to n8 to n11** and do not move by themselves:

  | Node | Claim | Size | How to move it |
  |---|---|---|---|
  | nst-n8 | `mongodb-class/data-mongo-2` | 20 Gi | Re-sync the replica set member on a new volume |
  | nst-n9 | `mongodb-class/data-mongo-0` | 20 Gi | Same |
  | nst-n9 | `agent-deployments/dockage-registry-data` | 50 Gi | Copy data (rsync / `crane copy`) to a new PVC |
  | nst-n9 | `opensource-tracker/valkey-data`, `valkey-backups` | 4 Gi each | Copy data, or restore from its backup CronJob |
  | nst-n9, n10, n11 | `s-harsh/data-typesense-ha-0/1/2` | 10 Gi each | Typesense HA re-syncs from peers; move one at a time |
  | nst-n11 | `reelforge/rf-cpu-cache-n11` | 20 Gi | Cache, safe to drop |

- **k3s uses the SQLite datastore** (`/var/lib/rancher/k3s/server/db/state.db`, about 600 MB plus a 540 MB WAL) on a single server. There are no etcd snapshots, so the backup is a copy of that file plus the server token and TLS directory.
- **Node logins:** nst-n1 has 53 local accounts, the `instructors` group has 18 members, and 19 accounts are in `sudo`. The k3s kubeconfig is readable by the `instructors` group.
- **Already broken (fix during the restructure):** Prometheus (`Init:0/1`), Loki (`ContainerCreating`), Overleaf (`CrashLoopBackOff`). Several student pods are stuck in `ContainerCreating`, most likely on Longhorn attach.

## Open questions

Krushn answered the first batch on 9 December (see the [decision log](#decision-log)). These are still open:

| # | Question | Default in this plan |
|---|---|---|
| 1 | Where do backups go? | Undecided. See [Backup options](#backup-options) below. Something must be in place before Saturday's window. |
| 2 | Who are the ~6 people who keep `sudo`? | Names needed before Window 2 (Sunday). |
| 3 | Student deploy pipeline: Kubero, extend NST Init, or custom? | Evaluate Kubero first (Phase 5). NST Init already exists in `apps` and could become the front end. |
| 4 | How do students sign in to Proxmox? | OpenID Connect against the college Google Workspace (or GitHub), via Cloudflare Access in front of `pve.nstsdc.org`. |

### Proxmox capacity (starting small)

We start with nst-n8 to nst-n11 and add machines as usage grows. With 8 GB RAM per node (about 6 GB usable after Proxmox itself), the four nodes fit roughly **10 to 12 small VMs (2 GB)** or **25 to 40 LXC containers (512 MB to 1 GB)** running at the same time. Watch RAM use in the Proxmox UI over the first few weeks; the cheapest way to grow is more RAM per node (the i5-9500 boards take 32 GB or more), then more nodes (nst-n5, or nst-n3/n4 if k3s can spare them).

### Backup options

"Backups" here means three things, in order of importance:

1. **App data on Longhorn volumes**: the Postgres databases (NST Events, OpenSource HQ, Forgejo, n8n, Zulip), the class MongoDB, Gatus, Forgejo repos. Today Longhorn only keeps **snapshots on the same disks**, so a dead disk or a wiped node loses them. Longhorn needs a *backup target* (NFS or S3) to copy volumes somewhere else.
2. **Cluster state**: the k3s SQLite database, server token and TLS certs on nst-n1, plus the Sealed Secrets key. Without these, rebuilding the cluster means redeploying everything by hand.
3. **Logical database dumps** (`pg_dump`, `mongodump`): small, portable, restorable into a fresh install.

Where to put them:

| Option | Cost | Pros | Cons |
|---|---|---|---|
| **Cloudflare R2** (S3-compatible) | ~$0.015/GB-month, no egress fees, 10 GB free | Off-site, survives anything on campus; Longhorn speaks S3 natively; we already use Cloudflare | Needs a payment method on the Cloudflare account; restore speed limited by campus uplink |
| **Backblaze B2 / AWS S3** | B2 ~$0.006/GB-month; S3 more | Same as R2 | Egress fees on restore (S3); another account to manage |
| **External USB disk or NAS on campus** (NFS or MinIO) | One-off, a 2 to 4 TB disk | Fast backups and restores over the LAN; no recurring cost | Same building as the cluster; someone has to own the box |
| **Stopgap: directory on nst-n7's 957 GB disk** (NFS export) | Free | Can be set up today | Not really a backup if nst-n7 dies; use only for this weekend |

**Recommendation:** for this weekend, use whichever of a USB disk on a spare machine or the nst-n7 stopgap is ready by Friday, so the migration has a safety net. After the weekend, add **Cloudflare R2** as the Longhorn backup target with daily backups of database volumes (retain 7) and weekly backups of the other Keep volumes (retain 4), and keep a local NAS copy if one turns up. Size estimate: Longhorn volumes total about 570 GiB provisioned but only about 100 GiB is actually used, and the volumes worth keeping are far smaller (see the next section).


### Which Longhorn volumes to preserve

We don't back up every volume. Mark each one below, then back up only the **Keep** rows before Saturday. **Drop** means "no backup before the migration"; it does not delete the volume. Volumes that turn out to be unused can be deleted after the weekend in a separate cleanup.

Snapshot from 9 December 2026. *Used* is Longhorn's actual size on disk. *Replicas on* lists the nodes holding copies (n8 to n11 are the ones leaving; n2 is dead). Suggestions are a starting point for Krushn to correct.

| Namespace | Volume (PVC) | Size / used | State | Replicas on | Suggestion | Why | Decision |
|---|---|---|---|---|---|---|---|
| `forgejo` | `data-forgejo-0` | 20 Gi / 0.5 | attached | n4, n9, n11 | **Keep** | Git repos | |
| `forgejo` | `pgdata-forgejo-db-0` | 10 Gi / 0.3 | attached | n4, n9, n11 | **Keep** | Forgejo database | |
| `forgejo` | `config-forgejo-0` | 1 Gi / 0.0 | attached | n3, n4, n9 | **Keep** | Forgejo config | |
| `forgejo` | `backups-forgejo-0` | 20 Gi / 0.5 | attached | n3, n9, n11 | Drop | Forgejo's own dumps; redundant once the above are backed up | |
| `nst-events` | `postgres-data-nst-postgres-0` | 10 Gi / 0.5 | attached, degraded | n4, n11 | **Keep** | NST Events database | |
| `nst-events` | `postgres-data-opensourcehq-postgres-0` | 10 Gi / 0.4 | attached | n9, n10, n11 | **Keep** | OpenSource HQ database | |
| `nst-events` | `nst-postgres-backups`, `opensourcehq-postgres-backups` | 10 Gi each / 0.3 | detached | mixed | Drop | Old dump CronJob output; take a fresh dump instead | |
| `n8n` | `data-postgres-0`, `n8n-data` | 10 + 5 Gi / 0.4 | attached, degraded | n4, n11 | **Keep** | n8n workflows and credentials | |
| `gatus` | `gatus-data` | 5 Gi / 0.2 | attached | n9, n10, n11 | Keep | Uptime history; small | |
| `oss-status` | `data-mongo-0` | 5 Gi / 1.0 | attached, degraded | n3, n4 | **Keep** | OSS status board data | |
| `p2p` | `data-seaweedfs-0` | 100 Gi / 3.4 | attached, degraded | n3 | **Keep** | P2P Prep uploaded files | |
| `p2p` | `backend-data` | 5 Gi / 0.1 | attached, degraded | n3, n10 | **Keep** | P2P Prep backend data | |
| `s-codemaverick` | `internship-uploads-data` | 1 Gi / 0.0 | attached | n4, n9, n10 | Keep | Kaizen uploads; tiny | |
| `monitoring` | `kube-prometheus-stack-grafana` | 5 Gi / 0.3 | attached, degraded | n7 | Keep | Grafana dashboards | |
| `monitoring` | `data-monitoring-postgres-0` | 5 Gi / 0.2 | attached, degraded | n7 | Ask | Unclear what uses it | |
| `monitoring` | `prometheus-…-prometheus-0` | 20 Gi / 6.5 | attached, degraded | n7 | Drop | Metrics; Prometheus is being rebuilt | |
| `monitoring` | `storage-loki-0` | 20 Gi / 5.2 | attached, degraded | n7 | Drop | Logs; Loki is being rebuilt | |
| `monitoring` | `alertmanager-…-0` | 2 Gi / 0.1 | attached | n9, n10, n11 | Drop | Silences only | |
| `cluster-watch` | `cluster-watch-data` | 2 Gi / 0.3 | attached | n8, n9, n11 | Drop | Live overview cache | |
| `nst-ai` | `open-webui-data` | 20 Gi / 1.3 | detached since 16 Nov | n4, n7, n9 | Keep | Open WebUI users and chats (service is parked) | |
| `nst-ai` | `litellm-db` | 5 Gi / 0.4 | detached since 16 Nov | n4, n7, n10 | Keep | LiteLLM keys and config | |
| `amlc-ber-jy` | `amlc-data` | 60 Gi / **54.9** | detached since 12 Oct | n2, n4 | **Ask** | Biggest volume, unused for 2 months; one replica on the dead n2 | |
| `s-dhruvchhabra29` | `home` | 50 Gi / 9.3 | attached | n8, n9, n11 | Ask | Student "home" for a Debian pod; move to their new VM? | |
| `s-shreyas`, `s-saiu` | `home` | 5 Gi each / 0.9, 0.2 | detached | n7 | Ask | Student homes; move to their new VMs? | |
| `s-vaibhav7000` | `home` | 5 Gi / 0.0 | **faulted** | none | Drop | Empty and faulted | |
| `s-harsh` | `postgres-data` | 10 Gi / 0.3 | detached since 8 Dec | n3 | Ask | Student app database | |
| `s-harsh` | `typesense-data-typesense-0` | 10 Gi / 0.4 | attached, degraded | n3, n9 | Ask | Search index; HA copies exist on local-path | |
| `s-harsh` | `grafana-data`, `prometheus-data`, `loki-data`, `tempo-data` | 35 Gi / 14.2 | attached, degraded | mixed | Drop | Student's own observability stack; telemetry only | |
| `s-harsh` | `data-nango-postgres-0` | 5 Gi / 0.0 | **faulted** | none | Drop | Empty and faulted | |
| `s-prabhav` | `sentinal-db-pvc` | 5 Gi / 0.3 | attached, degraded | n4, n11 | Ask | Sentinal database (pod is crash-looping) | |
| `default` | `sentinal-db-pvc` | 5 Gi / 0.2 | attached, degraded | n4, n10 | Ask | Looks like a duplicate of the above in `default` | |
| `s-prabhav` | `career-pyramids-app-code`, `sentinal-portal-app-code` | 2 + 1 Gi / 0.8 | detached | mixed | Drop | App code; rebuildable from Git | |
| `s-kanishk` | `data-portal-staging-mongo-0`, `data-portal-stg-mongo-0` | 5 + 2 Gi / 0.8 | detached since 2 Nov | mixed | Ask | Entrepreneurship Portal staging databases | |
| `s-ankush` | `n8n-data`, `n8n-postgres-data` | 5 + 10 Gi / 0.4 | detached since 10 Oct | mixed | Ask | Personal n8n, unused for 2 months | |
| `reelforge` | `rf-models` | 45 Gi / 0.0 | detached | none | Drop | Empty | |

If every **Keep** and **Ask** row is kept, that is roughly 75 GiB of actual data (most of it the 55 GiB `amlc-data`). Keep-only is under 10 GiB, which fits Cloudflare R2's free tier.

Not on Longhorn, so not in this table: the local-path volumes listed under [Current state](#current-state-that-shapes-the-plan) (class MongoDB, registry, Valkey, Typesense HA, Overleaf, Zulip Postgres) are handled in Phase 1.4 and by the database dumps.

## Timeline at a glance

| When (IST) | What | User impact |
|---|---|---|
| Wed 9 to Fri 11 Dec | Phase 0: prep, backups, announcements | None |
| **Sat 12 Dec, 10:00 to 14:00** | **Window 1:** Phase 1, move workloads off n8 to n11 | Apps on n8 to n11 restart once; databases down for up to ~15 min each; class MongoDB degraded |
| Sat 12 Dec, 14:00 to 20:00 | Phase 2: install Proxmox on n8 to n11 | None for production. Nodes are already empty. |
| **Sun 13 Dec, 10:00 to 13:00** | **Window 2:** Phase 3, lock down k3s and nodes | Student SSH logins to nodes end permanently. Brief Rancher and kubectl interruptions. |
| Sun 13 Dec, 13:00 to 18:00 | Phase 4: fix Prometheus, Loki, Overleaf; post-checks | Overleaf back (it's down already) |
| Following weeks | Phase 5: student deploy pipeline, GPU portal, queues | New features, no downtime |

The **point of no return** is wiping n8 to n11 for Proxmox (Phase 2, step 1). Up to then, every step can be undone by uncordoning the nodes.

---

## Phase 0: Prep (Wed 9 to Fri 11 Dec)

### Announce

- [ ] **Wed 9 Dec:** Post the first announcement (template below) on the usual channels and on [status.nstsdc.org](https://status.nstsdc.org) as a scheduled maintenance.
- [ ] **Fri 11 Dec:** Reminder, with the list of affected apps.
- [ ] **Sat 12 Dec 09:45:** "Starting now."
- [ ] After each window: "Done", or "Extended until HH:MM".

Message students who run apps on n8 to n11 directly. Owners with stateful apps (`s-harsh`, `s-codemaverick`, `s-prabhav`, `nst-events`, `opensource-tracker`, `p2p`) should know their app will restart.

<details>
<summary>Announcement template (first notice)</summary>

**Cluster maintenance: Sat 12 and Sun 13 December**

We're restructuring the NST cluster this weekend.

**Saturday 12 Dec, 10:00 to 14:00 IST.** We're moving apps off four machines. Most apps on `*.nstsdc.org` restart once and come back within a few minutes. Databases may be unavailable for up to 15 minutes. The class MongoDB will be slower while it re-syncs.

**Sunday 13 Dec, 10:00 to 13:00 IST.** Student SSH logins to cluster machines end. If you use a node login for experiments, you'll get a personal VM instead (details next week). Deployed apps are not affected.

Please don't deploy or change apps during these windows. Questions or worries: reply here before Friday.

</details>

### Pre-checks (Fri 11 Dec, and again Sat 09:30)

- [ ] `kubectl get nodes` shows n1, n3, n4, n6 to n11 Ready.
- [ ] Record a baseline: `kubectl get pods -A -o wide > pre-pods.txt`, `kubectl get pvc -A > pre-pvc.txt`, `kubectl get ingress -A > pre-ingress.txt`.
- [ ] Record which apps are healthy now (Gatus at status.nstsdc.org), so you don't chase failures that already existed.
- [ ] Check disk space: `df -h /var/lib/longhorn /var/lib/rancher` on n3, n4, n6, n7.
- [ ] Confirm someone can reach the server room on Saturday (for USB installs, BIOS, and if a node doesn't come back).
- [ ] Download the Proxmox VE 9.x ISO and write 2 USB sticks. Check the current version at [proxmox.com/downloads](https://www.proxmox.com/en/downloads).

### Backups (Fri 11 Dec, then a final delta Sat 09:30)

Store everything **off** n8 to n11, and ideally off the cluster.

- [ ] **k3s state** on nst-n1:
  ```bash
  sudo sqlite3 /var/lib/rancher/k3s/server/db/state.db ".backup '/root/backup/state-$(date +%F).db'"
  sudo tar czf /root/backup/k3s-server-$(date +%F).tgz \
    /var/lib/rancher/k3s/server/token /var/lib/rancher/k3s/server/tls /etc/rancher/k3s
  ```
  Copy both off the node.
- [ ] **Longhorn backup target.** Configure one (see [Backup options](#backup-options)), then back up every volume marked **Keep** in [Which Longhorn volumes to preserve](#which-longhorn-volumes-to-preserve):
  ```bash
  kubectl -n longhorn-system patch backuptargets.longhorn.io default --type merge \
    -p '{"spec":{"backupTargetURL":"nfs://<host>:/<path>"}}'
  ```
  Then in the Longhorn UI: Volume → select the Keep volumes → Create Backup. Confirm each shows a completed backup.
- [ ] **Databases (logical dumps)**, in addition to volume backups:
  ```bash
  kubectl -n nst-events exec nst-postgres-0 -- pg_dumpall -U postgres > nst-postgres.sql
  kubectl -n nst-events exec opensourcehq-postgres-0 -- pg_dumpall -U postgres > opensourcehq.sql
  kubectl -n forgejo exec forgejo-db-0 -- pg_dumpall -U postgres > forgejo.sql
  kubectl -n n8n exec postgres-0 -- pg_dumpall -U postgres > n8n.sql
  kubectl -n zulip-demo exec zulip-postgresql-0 -- pg_dumpall -U postgres > zulip.sql
  kubectl -n mongodb-class exec mongo-1 -- mongodump --archive > mongodb-class.archive
  ```
  (Check the user names and auth for each; some need a password from their Secret.)
- [ ] **Rancher:** install the Rancher Backups operator (`rancher-backup` chart) and take a one-off backup, or at least export Rancher's CRs: `kubectl get users.management.cattle.io,globalrolebindings,projects,projectroletemplatebindings -A -o yaml > rancher-crs.yaml`.
- [ ] **Registry data** (50 Gi on n9): rsync `/var/lib/rancher/k3s/storage/<pv-dir>` from nst-n9 to the backup target.
- [ ] **Cluster manifests:** `kubectl get all,ingress,pvc,secret,configmap,sealedsecret -A -o yaml > cluster-dump.yaml` (keep this private, it has secrets).
- [ ] **Sealed Secrets key:** `kubectl -n kube-system get secret -l sealedsecrets.bitnami.com/sealed-secrets-key -o yaml > sealed-secrets-key.yaml` (keep private).

### Storage prep (Fri 11 Dec, no downtime)

- [ ] Find out why the Longhorn node `nst-n6` is not Ready (`kubectl -n longhorn-system describe nodes.longhorn.io nst-n6`) and fix it.
- [ ] Enable Longhorn scheduling on nst-n6 and nst-n7 (Longhorn UI → Node → Edit → Scheduling: Enable), or:
  ```bash
  kubectl -n longhorn-system patch nodes.longhorn.io nst-n6 --type merge -p '{"spec":{"allowScheduling":true}}'
  kubectl -n longhorn-system patch nodes.longhorn.io nst-n7 --type merge -p '{"spec":{"allowScheduling":true}}'
  ```
- [ ] Remove the old nst-n2 from Longhorn and k3s before Krushn reinstalls it, so its stale replicas get rebuilt elsewhere: Longhorn UI → Node nst-n2 → disable scheduling, evict, then delete; then `kubectl delete node nst-n2`. Wait for degraded volumes to turn healthy. After the reinstall, rejoin it with the [Adding a Node](https://docs.nstsdc.org/guide/adding-a-node.html) guide; it adds 4 CPU / 8 GB to k3s, which helps after n8 to n11 leave.
- [ ] The 2 faulted volumes (`s-harsh/data-nango-postgres-0`, `s-vaibhav7000/home`) are empty; delete them after a check with their owners.

---

## Phase 1: Move workloads off n8 to n11 (Window 1, Sat 10:00 to 14:00)

Work one node at a time, in this order: **nst-n10, nst-n11, nst-n8, nst-n9** (n9 last, because it holds the registry and the most local data).

### 1.1 Open nst-n6 to general workloads (10:00)

```bash
kubectl taint node nst-n6 nvidia.com/gpu=reserved:NoSchedule-
kubectl taint node nst-n6 nvidia.com/gpu=reserved:PreferNoSchedule
```

The scheduler now prefers other nodes but can use nst-n6. GPU pods still need `nvidia.com/gpu` requests to get a slice, so nothing else changes for them.

### 1.2 Cordon all four (10:05)

```bash
kubectl cordon nst-n8 nst-n9 nst-n10 nst-n11
```

New pods stop landing there; nothing running is affected yet.

### 1.3 Evict Longhorn replicas (10:10, runs in the background)

```bash
for n in nst-n8 nst-n9 nst-n10 nst-n11; do
  kubectl -n longhorn-system patch nodes.longhorn.io $n --type merge \
    -p '{"spec":{"allowScheduling":false,"evictionRequested":true}}'
done
# Watch until no replicas are left on those nodes
watch 'kubectl -n longhorn-system get replicas.longhorn.io -o custom-columns=N:.spec.nodeID --no-headers | sort | uniq -c'
```

Rebuilds go faster for detached volumes. Attached ones rebuild live. Don't move on to wiping until every count for n8 to n11 is zero.

### 1.4 Move local-path data (10:15)

For each claim in the table above:

- **MongoDB class replica set** (`mongo-0` on n9, `mongo-2` on n8): check `rs.status()` first, and make sure the member you're moving is not the primary (`rs.stepDown()` if it is). One member at a time, delete its PVC and pod so the StatefulSet recreates it with a new volume on another node (switch the StatefulSet's `volumeClaimTemplates` storage class to `longhorn` if you want it to be movable in future). It re-syncs from the primary. Wait for `SECONDARY` state before doing the next one.
- **Registry** (`dockage-registry-data`, 50 Gi): scale to 0, create a new Longhorn PVC, rsync the data from nst-n9 into it (via a temporary pod or the node path), point the Deployment at it, scale to 1, `curl nst-n1:30500/v2/_catalog`.
- **Valkey** (`opensource-tracker`): same pattern, 4 Gi, or restore from its latest backup Job output.
- **Typesense HA**: delete one member's PVC and pod at a time, wait for it to rejoin and re-sync, then the next.
- **reelforge cache:** delete the PVC; it rebuilds.

### 1.5 Drain, one node at a time (from about 11:00)

```bash
kubectl drain nst-n10 --ignore-daemonsets --delete-emptydir-data --timeout=10m
# check the moved pods
kubectl get pods -A -o wide | grep -v Running | grep -v Completed
```

Repeat for nst-n11, nst-n8, nst-n9. After each node, check:

- Every pod that was on the node is Running elsewhere (compare with `pre-pods.txt`).
- Gatus shows the same services green as the baseline.
- Postgres pods (`nst-postgres-0`, `forgejo-db-0`, `n8n/postgres-0`, `opensourcehq-postgres-0`) accept connections.

If a PodDisruptionBudget blocks a drain, find it with `kubectl get pdb -A` and handle that app by hand; don't use `--disable-eviction` blindly.

### 1.6 Remove the nodes from k3s (about 13:30)

Only when all four drains are clean **and** Longhorn shows zero replicas on them:

```bash
for n in nst-n8 nst-n9 nst-n10 nst-n11; do
  kubectl -n longhorn-system delete nodes.longhorn.io $n
  kubectl delete node $n
done
# on each node
sudo /usr/local/bin/k3s-agent-uninstall.sh
```

### Phase 1 checks (14:00)

- [ ] `kubectl get nodes`: n1, n3, n4, n6, n7 Ready.
- [ ] All Longhorn volumes healthy or, for single-replica volumes, attached.
- [ ] Gatus matches the baseline.
- [ ] Send "Window 1 done".

### Phase 1 rollback

Before the nodes are wiped, rollback is simple: `kubectl uncordon` the nodes (or re-run the k3s agent install if you already uninstalled it), set `allowScheduling: true` on their Longhorn nodes, and put the nst-n6 taint back. Pods will spread back over time. For a broken database, restore from the Friday dump or the Longhorn backup.

---

## Phase 2: Proxmox VE on n8 to n11 (Sat 14:00 to 20:00)

> [!CAUTION]
> **Point of no return.** Step 2.1 wipes the disks. Only start once Phase 1 checks pass and backups are confirmed readable.

### 2.1 Install

- [ ] Install Proxmox VE 9.x from USB on each node. Keep the same hostnames and IPs (`192.168.136.152` to `.155`). Use **ext4 + LVM-thin** on the 240 GB SSD (ZFS needs RAM these nodes don't have).
- [ ] Switch to the no-subscription repository and update.
- [ ] Create the cluster on nst-n8 (`pvecm create nst-pve`) and join n9, n10, n11 (`pvecm add 192.168.136.152`). Four votes; the cluster keeps quorum with one node down.

### 2.2 Network isolation

Student VMs must not be able to reach the k3s nodes or the campus LAN.

- [ ] Create an SDN **Simple** zone with a VNet (e.g. `students`, `10.20.0.0/16`) with SNAT and DHCP, so VMs get internet access through the host but sit on their own subnet.
- [ ] Enable the Proxmox firewall at datacenter level. On the `students` VNet, **drop** traffic to `192.168.136.0/20` (cluster LAN) and to `10.42.0.0/16`, `10.43.0.0/16` (k3s pod and service ranges), and allow everything else outbound.
- [ ] Block VM-to-VM traffic between students unless a class needs it (security group on the VNet).

### 2.3 Access and accounts

- [ ] Add an **OpenID Connect realm** (college Google Workspace or GitHub) so students sign in without a Proxmox password.
- [ ] Publish the web UI as `pve.nstsdc.org` through the Cloudflare tunnel, behind **Cloudflare Access** limited to the college email domain.
- [ ] Create groups `pve-admins` and `students`. Admins get `Administrator`; students get nothing at datacenter level.
- [ ] Per student: a **pool** `stu-<username>`, with the student granted `PVEVMUser` on that pool only. They can start, stop, use the console, and snapshot their own VMs, and can't see anyone else's.

### 2.4 Templates and sizing

- [ ] Build an Ubuntu 26.04 cloud-init VM template (2 vCPU, 2 GB RAM, 20 GB disk) and a Debian LXC template (1 vCPU, 512 MB to 1 GB).
- [ ] Write a small provisioning script (`pvesh` or the API) that, for a class roster CSV, clones a template into each student's pool with a fixed size. Proxmox has no hard per-pool resource quota, so the script is what enforces "one VM, fixed size per student".
- [ ] Default to **LXC containers** for most labs (much lower RAM per student) and use full VMs only when a lab needs its own kernel (kernel modules, Docker-in-VM, nested virtualisation).
- [ ] Set a semester-end cleanup: destroy all `stu-*` pools, or snapshot and archive.

### Phase 2 checks

- [ ] `pvecm status` shows 4 nodes, quorate.
- [ ] A test student account can sign in, sees only its own pool, opens the console, and has internet.
- [ ] From the test VM, `ping 192.168.136.145` and `curl -k https://192.168.136.145:6443` both **fail**.

### Phase 2 rollback

Reinstall Ubuntu and rejoin k3s with the [Adding a Node](https://docs.nstsdc.org/guide/adding-a-node.html) guide. Restore any local-path data from the Friday backups.

---

## Phase 3: Lock down k3s (Window 2, Sun 10:00 to 13:00)

### 3.1 Node logins

- [ ] Confirm the list of about 6 admins who keep `sudo` (open question 2). Nobody else gets direct machine access: everyone else uses apps, VMs and containers only.
- [ ] On every k3s node: lock or remove all other accounts (`usermod -L -e 1 <user>`), remove them from `sudo` and `instructors`, and clear `/etc/sudoers.d/` entries that aren't for admins.
- [ ] Restrict SSH: `AllowGroups clusteradmins` in `/etc/ssh/sshd_config.d/`. Keep the Cloudflare SSH route for admins only.
- [ ] Tighten the kubeconfig: set `write-kubeconfig-group` in `/etc/rancher/k3s/config.yaml` to the admin group and restart k3s (brief API blip).

### 3.2 Kubernetes access

- [ ] In Rancher, remove student users' project and cluster role bindings (they keep nothing until the deploy pipeline exists). Keep instructors' bindings.
- [ ] Revoke old student kubeconfig tokens (`cattle-tokens`) and service account tokens handed out in `s-*` / `u-*` namespaces.
- [ ] Apply to every student namespace (`s-*`, `stu-*`, the `apps` namespace for NST Init apps):
  - Pod Security Admission label `pod-security.kubernetes.io/enforce=restricted` (check that existing apps still start; use `baseline` where they don't).
  - A default-deny NetworkPolicy, plus allow-from-Traefik and allow-DNS.
  - A ResourceQuota and LimitRange (e.g. 2 CPU, 2 Gi, 5 Gi storage per student namespace).
- [ ] Clean up: there are about 225 namespaces, many `u-*` ones created by Rancher for users who no longer deploy anything. List empty ones and delete them after a check.

### 3.3 Scheduling

- [ ] Create PriorityClasses `platform` (Rancher, Traefik, cert-manager, databases), `instructor`, `student`, so student pods get evicted first under pressure.
- [ ] Label nodes: `role=compute` on n3, n4, n6, n7 and `nst/gpu=true` on n6, n7.

### Phase 3 rollback

Re-add users with `usermod -U -e ''` and restore `sudoers.d` from the backup tarball; remove the PSA labels with `kubectl label ns <ns> pod-security.kubernetes.io/enforce-`.

---

## Phase 4: Fix monitoring and Overleaf (Sun 13:00 to 18:00)

- [ ] **Prometheus** (stuck `Init:0/1`) and **Loki** (stuck `ContainerCreating`): check `kubectl describe` for volume attach errors. Most likely Longhorn; with Phase 0's Longhorn fixes they may recover. Otherwise recreate their PVCs (metrics and logs are disposable).
- [ ] **node-exporter** pending on one node: likely the nst-n2 leftover; it clears when nst-n2 is removed.
- [ ] **Overleaf** (`CrashLoopBackOff`, data on local-path on nst-n4): read the logs, check Mongo and Redis in the `overleaf` namespace, then fix. Consider moving its three local-path volumes to Longhorn while it's down.
- [ ] Add Gatus checks for anything new (Proxmox UI).

### Post-checks (Sun 18:00)

- [ ] Every app that was green on Saturday morning is green (Gatus + `kubectl get deploy,sts -A`).
- [ ] Longhorn: all volumes healthy; a test backup to the backup target succeeds.
- [ ] Recurring Longhorn **backup** jobs (not just snapshots) exist for databases: daily, retain 7.
- [ ] A student test account can't SSH to any node and can't use the k3s API.
- [ ] Docs updated: [Node Inventory](https://docs.nstsdc.org/guide/nodes.html), [Apps & Services](https://docs.nstsdc.org/services/), [Accessing the Cluster](https://docs.nstsdc.org/guide/access.html), and the decision log below.
- [ ] Send "Maintenance complete" with links to what's new.

---

## Phase 5: After the weekend

These don't need downtime. They build the student-facing pieces on top of the new layout.

### Student deploy pipeline ("connect a repo and forget it")

Goal: a student signs in with GitHub, picks a repo, and every push builds and deploys to `<app>.nstsdc.org` in their own namespace with quotas.

1. **Evaluate Kubero** ([kubero-dev/kubero](https://github.com/kubero-dev/kubero)) for one week with 2 or 3 volunteer students. Check: GitHub login, per-student namespaces and quotas, Buildpacks or Dockerfile builds on our hardware, custom domains under `*.nstsdc.org`, that students can't escape to raw kubectl, and how it handles databases.
2. **Compare with extending NST Init**, which already deploys student apps into `apps` and students know it. It may only need a webhook-triggered build step.
3. **Fallback (fully ours):** a GitHub App that receives push webhooks, builds with Kaniko or Cloud Native Buildpacks in a locked-down build namespace, pushes to the cluster registry, and writes manifests to a GitOps repo that Fleet (already installed) or Argo CD applies.
4. Whichever wins: builds run with CPU/memory limits and a timeout; images come from approved base images; apps get the `student` PriorityClass.
5. Migrate existing student apps (in `apps` and `s-*`) into the new pipeline, then delete the old namespaces.

### GPU access

- **Keep HAMi** for fractional sharing on nst-n6 and nst-n7 (up to 30 slices per card, with memory limits via `nvidia.com/gpumem`).
- **GPU notebook portal:** reinstall JupyterHub (Zero to JupyterHub chart) at a new hostname, with GitHub or Google login and KubeSpawner profiles such as *CPU only*, *GPU small (4 GB)*, *GPU large (12 GB)*. Turn on the idle culler (e.g. 60 min) so slices free up. Store notebooks on Longhorn with a small per-user quota.
- **Batch jobs with Kueue:** a `ClusterQueue` per group (`instructors`, `students`) in one cohort, with instructors getting a guaranteed share and higher priority, and students able to borrow idle capacity. Each namespace gets a `LocalQueue`. Students submit jobs through the portal or the deploy pipeline, never with raw kubectl.
- **Student VMs stay CPU-only.** GPU passthrough would lock a whole card to one VM.

### Longer term

- Move k3s from SQLite to embedded etcd and add a second and third server, so nst-n1 isn't a single point of failure.
- RAM upgrade for the Proxmox nodes.
- Bring nst-n5 back (as a k3s worker or a 5th Proxmox node).

---

## Decision log

| Date | Decision |
|---|---|
| 9 Dec 2026 | Isolate instructor and student workloads. Students never get raw k8s access or node logins. |
| 9 Dec 2026 | Students run production apps on k3s through a "connect a GitHub repo, build and deploy on every push" pipeline. Evaluate Kubero first. |
| 9 Dec 2026 | Four machines become a Proxmox cluster for student experiment VMs (CPU-only). |
| 9 Dec 2026 | GPUs stay in k3s: HAMi slices, a JupyterHub GPU notebook portal with idle culling, and Kueue queues with instructor priority. |
| 9 Dec 2026 | Overleaf, Prometheus and Loki stay broken until the restructure, then get fixed in Phase 4. |
| 9 Dec 2026 | Proxmox starts small with nst-n8 to nst-n11; add machines as usage grows. |
| 9 Dec 2026 | After the migration, only about 6 people have `sudo`. Nobody else gets direct machine access, only apps, VMs and containers. |
| 9 Dec 2026 | Krushn reinstalls nst-n2. |
| 9 Dec 2026 | Backup target still to be chosen (options listed above). |
