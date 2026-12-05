/**
 * Global site availability configuration.
 * Set `suspended: false` to restore normal website operation.
 */
export const siteStatus = {
  suspended: true,
  title: "Site Down Due to Payment Failures",
  heading: "Site Down Due to Payment Failures",
  message:
    "This website has been temporarily taken down due to unresolved payment failures and overdue balance.",
  subMessage:
    "Service will remain unavailable until the pending payment is settled with the developer.",
} as const;
