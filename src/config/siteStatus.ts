/**
 * Global site availability configuration.
 * Set `suspended: false` to restore normal website operation.
 */
export const siteStatus = {
  suspended: true,
  title: "Website Down Due to Payment Failure",
  heading: "Website Down Due to Payment Failure",
  message: "Website down due to payment failure.",
} as const;
