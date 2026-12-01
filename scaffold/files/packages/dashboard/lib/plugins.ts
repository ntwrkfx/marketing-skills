// Plugin nav registry — the dashboard's extension point.
//
// After a kit is staged and its implementation is verified for this runtime,
// register its dashboard page under app/<route>/ by adding one entry here.
// Disabled entries stay in the codebase but are hidden from nav.

export interface PluginNavEntry {
  key: string;
  label: string;
  href: string;
  group: string;
  enabled: boolean;
}

export const pluginNavEntries: PluginNavEntry[] = [
  // Example (added by the `seo` plugin):
  // {
  //   key: "seo",
  //   label: "SEO",
  //   href: "/seo",
  //   group: "Channels",
  //   enabled: true,
  // },
];
