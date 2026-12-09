# Introduction

The NST Compute Cluster is an 11-node bare-metal Kubernetes cluster located at Newton School of Technology, Ajeenkya DY Patil University. It was built from scratch as both a teaching platform and a production-grade internal cloud.

## What it is

- Eleven physical machines (one control plane, ten workers, two with NVIDIA GPUs) running K3s
- Public access via Cloudflare Tunnel — no static IP needed
- Self-service app deployment for students
- Hosts 50+ apps: Rancher, Forgejo, Zulip, n8n, monitoring, club apps and student projects (see the [Apps & Services Directory](/services/directory))

## Why it exists

Most students learn Kubernetes from tutorials that run on managed cloud services. Someone else provisioned the machines, configured the network, and set up the cluster. You just type `kubectl apply` and it works.

That is not how infrastructure works in the real world.

This cluster exists so you can see — and eventually operate — every layer of the stack. From the physical machines and their network configuration, through the Kubernetes control plane, all the way up to the apps running on top. Nothing is hidden, nothing is abstracted away.

## How these docs are organized

**Guide** — Narrative documentation that walks through how the cluster was built, step by step. Start here if you want to understand the system from the ground up.

**Services** — Documentation for each service running on the cluster (NST Init, Forgejo, Zulip, etc), plus the full apps directory. Start here if you just want to use something.

**Reference** — Lookup material: command cheat sheets, file maps, namespace inventories, troubleshooting guides, and tips.

## The stack

| Component | Role |
|---|---|
| Ubuntu 26.04.1 LTS | Operating system on all nodes |
| K3s v1.36.5 | Lightweight Kubernetes distribution |
| Traefik v3.7 | Ingress controller (routes HTTP traffic to apps) |
| Cloudflare Tunnel | Public access without a static IP |
| Rancher v2.15.2 | Web-based cluster management UI |
| cert-manager v1.19.2 | Automatic TLS certificate management |
| Fleet v0.16.2 | GitOps continuous delivery |
| Longhorn 1.12 | Replicated persistent storage |
| NVIDIA GPU Operator + HAMi | GPU drivers and GPU sharing on nst-n6 / nst-n7 |
| KEDA + HTTP add-on | Autoscaling and scale-to-zero |
| kube-prometheus-stack + Loki | Metrics, dashboards, alerts and logs |
| Sealed Secrets | Encrypted secrets that can live in Git |
| grantctl | Linux user and SSH/sudo access across all nodes |
| Helm | Package manager for Kubernetes |

## Quick links

| Service | URL |
|---|---|
| Rancher | [rancher.nstsdc.org](https://rancher.nstsdc.org) |
| NST Init | [init.nstsdc.org](https://init.nstsdc.org) |
| Forgejo | [git.nstsdc.org](https://git.nstsdc.org) |
| Zulip | [zulip-demo.nstsdc.org](https://zulip-demo.nstsdc.org) |
| Status page | [status.nstsdc.org](https://status.nstsdc.org) |
| Everything else | [Apps & Services Directory](/services/directory) |
