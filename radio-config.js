// Public site settings. The HTTPS stream bridge is hosted separately on Railway.
window.NOVA_RADIO_CONFIG = {
  STREAM_PROXY_BASE: "https://nova-radio-https-stream-bridge-production.up.railway.app"
};

// Manual sponsor placements for Ar Music.
// Replace the sample copy, image URL and destination link when you have an advertiser.
// Use a direct HTTPS image URL for image, and a public HTTPS URL (or #advertise) for href.
window.AR_MUSIC_ADS = {
  billboard: {
    enabled: true,
    label: "AD SPACE AVAILABLE · HOMEPAGE BILLBOARD",
    title: "Your brand belongs in the mix.",
    description: "A bold, high-visibility placement for a brand with something to say.",
    button: "Explore placements",
    href: "#advertise",
    image: ""
  },
  inFeed: {
    enabled: true,
    label: "PARTNER SPOTLIGHT",
    title: "Make your message part of the mix.",
    button: "Explore ad space",
    href: "#advertise"
  }
};
