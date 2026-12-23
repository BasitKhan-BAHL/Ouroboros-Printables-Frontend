export default {
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  // The site has few pages, so the browser gets the whole list at once instead
  // of asking the server about each link it meets.
  routeDiscovery: { mode: "initial" },
};
