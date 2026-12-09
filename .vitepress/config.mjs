import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid(defineConfig({
  title: 'NST Compute Cluster',
  description: 'Documentation for the Newton School of Technology Compute Cluster',
  base: process.env.VITEPRESS_BASE || '/',
  
  mermaid: {},
  mermaidPlugin: {
    class: 'mermaid'
  },
  
  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Guide', link: '/guide/' },
      { text: 'Services', link: '/services/' },
      { text: 'Apps', link: '/services/directory' },
      { text: 'Reference', link: '/reference/' },
      { text: 'Restructure Plan', link: '/plans/restructure' },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Introduction', link: '/guide/' },
            { text: 'Architecture', link: '/guide/architecture' },
            { text: 'Accessing the Cluster', link: '/guide/access' },
          ]
        },
        {
          text: 'Hardware & Network',
          items: [
            { text: 'Node Inventory', link: '/guide/nodes' },
            { text: 'Network Configuration', link: '/guide/networking' },
            { text: 'Cloudflare Tunnel', link: '/guide/cloudflare-tunnel' },
          ]
        },
        {
          text: 'Kubernetes',
          items: [
            { text: 'K3s Installation', link: '/guide/k3s-install' },
            { text: 'Multi-Node Setup', link: '/guide/multi-node' },
            { text: 'Traefik Ingress', link: '/guide/traefik' },
            { text: 'Deploying Your First App', link: '/guide/first-app' },
          ]
        },
        {
          text: 'Cluster Management',
          items: [
            { text: 'Rancher', link: '/guide/rancher' },
            { text: 'cert-manager & TLS', link: '/guide/cert-manager' },
            { text: 'Fleet (GitOps)', link: '/guide/fleet' },
            { text: 'Adding a Node', link: '/guide/adding-a-node' },
          ]
        },
        {
          text: 'Tutorials',
          items: [
            { text: 'Deploy a Web App', link: '/guide/tutorial-deploy-app' },
            { text: 'Get a Public URL', link: '/guide/tutorial-public-url' },
            { text: 'Debug a Broken Pod', link: '/guide/tutorial-debugging' },
          ]
        },
      ],

      '/services/': [
        {
          text: 'Platform Services',
          items: [
            { text: 'Overview', link: '/services/' },
            { text: 'Apps & Services Directory', link: '/services/directory' },
            { text: 'NST Init', link: '/services/nst-init' },
            { text: 'Overleaf', link: '/services/overleaf' },
            { text: 'Container Registry', link: '/services/registry' },
          ]
        },
        {
          text: 'Retired',
          items: [
            { text: 'JupyterHub', link: '/services/jupyterhub' },
            { text: 'Student Sandbox', link: '/services/sandbox' },
          ]
        },
        {
          text: 'Fun Stuff',
          items: [
            { text: 'Minecraft Server', link: '/services/minecraft' },
          ]
        },
      ],

      '/plans/': [
        {
          text: 'Plans',
          items: [
            { text: 'Cluster Restructure (Dec 2026)', link: '/plans/restructure' },
          ]
        },
      ],

      '/reference/': [
        {
          text: 'Reference',
          items: [
            { text: 'Cheat Sheet', link: '/reference/' },
            { text: 'File Map', link: '/reference/file-map' },
            { text: 'Namespace Inventory', link: '/reference/namespaces' },
            { text: 'Helm Releases', link: '/reference/helm' },
            { text: 'Troubleshooting', link: '/reference/troubleshooting' },
            { text: 'Tips & Tricks', link: '/reference/tips' },
            { text: 'Aspirations', link: '/reference/aspirations' },
            { text: 'Restructure Plan', link: '/plans/restructure' },
            { text: 'Project Ideas', link: '/reference/project-ideas' },
            { text: 'Credits', link: '/reference/credits' },
          ]
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/nst-sdc' }
    ],

    footer: {
      message: 'Built by students, for students.',
      copyright: 'Newton School of Technology'
    },

    search: {
      provider: 'local'
    }
  }
}
))
