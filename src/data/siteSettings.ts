export interface TrainerProfile {
  name: string;
  role: string;
  credentials: string;
  confirmed: boolean;
}

export interface PricingOption {
  name: string;
  priceNpr: string;
  summary: string;
  confirmed: boolean;
}

export const SITE_BUSINESS_SETTINGS = {
  brandName: 'AECS English Studio',
  legalEntity: 'Abroad Education Consultancy Services',
  // Set `confirmed: true` only after the owner verifies official credentials, trainers, pricing, and contact info.
  officialDetPartner: {
    confirmed: false,
    badgeLabel: '',
  },
  duolingoCertifiedTrainer: {
    confirmed: false,
    label: '',
  },
  address: {
    confirmed: false,
    value: '',
  },
  phone: {
    confirmed: false,
    value: '',
  },
  email: {
    confirmed: false,
    value: '',
  },
  trainers: [] as TrainerProfile[],
  pricing: [] as PricingOption[],
};
