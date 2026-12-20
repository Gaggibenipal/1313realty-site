/**
 * Centralized site & compliance configuration for 1313 Realty (1313realty.ca).
 * Update placeholders here before launching live production traffic.
 */
export const siteConfig = {
  brandName: '1313 REALTY',
  domain: '1313realty.ca',
  city: 'Edmonton, Alberta',
  agentName: 'Gurpreet Singh',
  agentTitle: 'Associate, REALTOR®',
  agentInitials: 'GS',
  // Drop your headshot from @i_gurpreet_realtor into `public/agent-photo.jpg` to replace the initials fallback automatically
  agentPhoto: '/agent-photo.jpg',
  agentBio:
    'Trusted Edmonton real estate advisor blending hyper-local market intelligence with modern marketing. Whether you are buying in a rising community or preparing a standout listing launch, you get direct, transparent representation from first tour to possession.',
  brokerageName: '1313 Realty',
  brokerageAddress: '10180 101 Street NW, Suite 1313, Edmonton, AB T5J 3S4',
  phone: '(780) 862-0801',
  // Clean branded public email — forward gurpreet@1313realty.ca -> your Gmail in GoDaddy/email routing
  email: 'gurpreet@1313realty.ca',
  recaLicenseNote:
    'Licensed by the Real Estate Council of Alberta (RECA). Independently owned and operated brokerage serving Edmonton and surrounding capital region.',
  social: {
    instagram: 'https://www.instagram.com/i_gurpreet_realtor/',
    linkedin: 'https://linkedin.com/',
  },
  neighborhoods: [
    {
      name: 'Windermere',
      tagline: 'Ravine Estates & River Valley',
      avgPrice: '$980K',
      coords: [2.1, 0.7, 1.15],
      color: '#D4AF37',
    },
    {
      name: 'Glenora',
      tagline: 'Architectural Heritage Infill',
      avgPrice: '$1.35M',
      coords: [-2.05, 0.95, 1.05],
      color: '#38BDF8',
    },
    {
      name: 'Chapelle',
      tagline: 'Modern Southwest Communities',
      avgPrice: '$545K',
      coords: [1.65, -1.15, 1.35],
      color: '#38BDF8',
    },
    {
      name: 'Garneau',
      tagline: 'U of A & Old Strathcona Culture',
      avgPrice: '$735K',
      coords: [-1.4, -0.9, 1.75],
      color: '#D4AF37',
    },
    {
      name: 'Griesbach',
      tagline: 'Parkland & Lake Living',
      avgPrice: '$610K',
      coords: [-0.25, 1.65, -1.55],
      color: '#38BDF8',
    },
    {
      name: 'Downtown',
      tagline: 'ICE District & Skyline Penthouses',
      avgPrice: '$895K',
      coords: [0.35, -0.1, -2.2],
      color: '#D4AF37',
    },
  ],
};
