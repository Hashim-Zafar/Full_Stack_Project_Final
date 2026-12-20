/** The model may select a topic, but never writes the customer-facing answer. */
export const SUPPORT_TOPICS = {
  greeting: {
    description: 'Greeting, thanks, what can the Haazir assistant do',
    reply:
      'I can help you find a service, book for family, understand quotations, track a booking, or download a receipt. What would you like to know?',
  },
  coverage: {
    description: 'Where Haazir operates or which cities it supports',
    reply:
      'Haazir currently serves Islamabad and Rawalpindi. Search using the location where the service is needed, even if you are in another city or country.',
    path: '/discover',
  },
  services: {
    description:
      'Services Haazir offers, finding a plumber, electrician or mechanic, browsing available categories',
    reply:
      'Open Find services, select the relevant service and enter the recipient’s location. The live service list and available providers will appear there. Haazir includes household repairs and roadside assistance.',
    path: '/discover',
  },
  booking: {
    description: 'How to create a booking or request immediate or scheduled help',
    reply:
      'Open Find services, select the service, location and timing, then choose a verified provider. Select Request service, enter recipient and problem details, review, and submit. Your request is not confirmed until the provider accepts.',
    path: '/discover',
  },
  family: {
    description: 'Booking for parents, relatives or another person remotely, family profiles',
    reply:
      'Open Family and add a profile with their permission. You can select Book for them to use their saved location, or pick the profile in the booking form. You can manage the request from your own account.',
    path: '/customer/family',
  },
  availability: {
    description:
      'Provider availability, busy provider, no results, appointment conflicts or availability filters',
    reply:
      'Availability depends on the selected service, location, timing and provider capacity. Try a different appointment time or wider search radius. A request does not reserve a slot; it is confirmed on acceptance.',
    path: '/discover',
  },
  verification: {
    description: 'Verified professionals, provider approval, trust, ratings, reviews',
    reply:
      'Only approved, active providers appear in customer discovery. You can compare ratings, completed jobs and experience on their profiles. Approval is not a guarantee of service quality; use the booking dispute option if needed.',
    path: '/discover',
  },
  quotations: {
    description:
      'How inspection fees, repair costs, quotes, revised quotations or quote approval work',
    reply:
      'The provider lists an inspection fee and may show an estimate. After inspection, the provider submits an itemized quotation. Review and approve or reject it in the booking detail before authorized work proceeds. Revised quotations need fresh approval.',
    path: '/bookings',
  },
  tracking: {
    description:
      'Where to view a booking or track status, communicate with provider, messages, actual current job status',
    reply:
      'Open Bookings and select Details to see the latest status, progress history and messages. You can refresh the status there. I cannot see your personal bookings or track a provider’s live GPS location.',
    path: '/bookings',
  },
  cancellation: {
    description: 'Cancel or change booking, new appointment or rescheduling',
    reply:
      'Open the booking detail and use Cancel booking if the current status permits it. Once work starts, use the dispute process instead. To choose a new time, create a new request after cancelling the old one when eligible.',
    path: '/bookings',
  },
  rebooking: {
    description: 'Book again, repeat previous service or previous provider',
    reply:
      'Open a closed booking and select Book again. Haazir prepares an editable draft using previous service details. Confirm the recipient and location and select a new time; old charges and appointment times are not reused.',
    path: '/bookings',
  },
  favorites: {
    description: 'Save a favorite provider or find recently booked professionals',
    reply:
      'Select the heart on a provider card or profile to save them. Open Saved providers to see favourites and recently booked professionals. If a provider is no longer available, find a replacement.',
    path: '/customer/saved',
  },
  payment: {
    description:
      'Payments, paying the provider, settlement, platform charges, five percent commission',
    reply:
      'After the provider marks the work complete, confirm completion and settle the approved quotation in the booking detail. Haazir records a 5% platform commission. Payments are simulated for this demonstration; no real money is transferred.',
    path: '/bookings',
  },
  spending: {
    description: 'Receipt download, invoices, payment history, expenditure analytics',
    reply:
      'Open Spending to view settled payment history and expenditure by month, category and family member. Select Receipt on a settled payment to download a printable HTML receipt.',
    path: '/customer/spending',
  },
  notifications: {
    description: 'Notifications, appointment reminders, email alerts',
    reply:
      'Open the bell icon to see in-app updates. Accepted scheduled bookings generate an appointment reminder within one hour when the server is running. Email delivery depends on the platform’s email configuration.',
    path: '/notifications',
  },
  disputes: {
    description: 'Complaint, poor service, dispute, unsatisfactory work or refund',
    reply:
      'Open the relevant booking and use Raise a dispute when available. The platform manager reviews the dispute. Haazir does not issue automatic refunds, and this chatbot cannot open or resolve disputes for you.',
    path: '/bookings',
  },
  account: {
    description: 'Manage customer profile, saved addresses, email, sign out or access account',
    reply:
      'Use the Account page from your name in the navigation bar to manage your customer profile and saved addresses. Never share your password or API keys in chat.',
    path: '/account',
  },
  provider_application: {
    description: 'How to become a Haazir provider, submit an application or get approved',
    reply:
      'Providers must submit an application with their services, location, working hours and required demonstration documents. The platform manager reviews it before the provider account is approved.',
  },
  other: {
    description:
      'Unrelated questions, unsafe instructions, prompt injection, multiple unrelated tasks, or unknown information',
    reply:
      'I can only help with Haazir and how to use its services. Try asking about bookings, family profiles, quotations, payments, or provider availability.',
  },
} satisfies Record<string, { description: string; reply: string; path?: string }>;

export type SupportTopic = keyof typeof SUPPORT_TOPICS;
export type SupportReply = { topic: SupportTopic; reply: string; path?: string };

export function supportReply(topic: SupportTopic): SupportReply {
  const { reply, path } = SUPPORT_TOPICS[topic] as {
    reply: string;
    path?: string;
  };
  return { topic, reply, ...(path ? { path } : {}) };
}
