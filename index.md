---
layout: home

hero:
  name: NST Compute Cluster
  # text: Student-Built Kubernetes Infrastructure
  tagline: An 11-node on-premise Kubernetes cluster at Newton School of Technology, with GPU nodes, built from scratch and documented for learning.
  actions:
    - theme: brand
      text: Get Started
      link: /guide/
    - theme: alt
      text: Apps & Services
      link: /services/
    - theme: alt
      text: Reference
      link: /reference/
    - theme: alt
      text: Project Ideas
      link: /reference/project-ideas

features:
  - title: Real Infrastructure
    details: Eleven physical machines running K3s, including two GPU nodes with NVIDIA RTX PRO 4000 Blackwell cards. You deploy here, it runs on actual hardware in the campus server room.
  - title: Public by Default
    details: Every app you deploy gets a public URL at *.nstsdc.org via Cloudflare Tunnel — no static IP, no port forwarding, no router access needed.
  - title: Learn by Building
    details: This cluster was set up step-by-step as a learning exercise. The docs walk through every decision, every mistake, and every fix.
  - title: Self-Service Deployment
    details: Use NST Init to deploy your containerized apps, or go hands-on with kubectl in your own namespace. Forgejo for Git, Zulip for chat, n8n for automation.
---

::: warning Cluster restructure: 12 and 13 December 2026
We're restructuring the cluster this weekend. Students get personal VMs for experiments, and production apps move to a simpler deploy-on-push pipeline. Some apps will restart during the maintenance windows (Saturday 10:00 to 14:00 and Sunday 10:00 to 13:00 IST).

[Read the restructure plan on GitHub →](https://github.com/nst-sdc/nst-cluster-docs/blob/main/RESTRUCTURE.md)
:::

## What's running

More than 50 apps and services are live on the cluster. See [Apps & Services](/services/) for every URL and its status.

| | |
|---|---|
| **Platform** | [Rancher](https://rancher.nstsdc.org) · [NST Init](https://init.nstsdc.org) · [Forgejo](https://git.nstsdc.org) · [Zulip](https://zulip-demo.nstsdc.org) · [n8n](https://n8n.nstsdc.org) · [Downloads](https://downloads.nstsdc.org) |
| **Status** | [status.nstsdc.org](https://status.nstsdc.org) · [cluster.nstsdc.org](https://cluster.nstsdc.org) · [Grafana](https://monitoring.nstsdc.org) |
| **Club & events** | [Events](https://events.nstsdc.org) · [OpenSource HQ](https://org.nstsdc.org) · [OS Tracker](https://os.nstsdc.org) · [P2P Prep](https://p2p.nstsdc.org) · [Entrepreneurship Portal](https://entrepreneurship-portal.nstsdc.org) |
