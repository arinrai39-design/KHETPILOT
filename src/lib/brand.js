/**
 * Centralized KHETPILOT branding configuration.
 * Change business details, tagline, or contact numbers here in one place.
 */
export const BRAND = {
  productName: 'KHETPILOT',
  productNameHi: 'खेतपायलट',
  businessName: 'Dharti Agri Rentals',
  businessNameHi: 'धरती एग्री रेंटल्स',
  location: 'Near Indore, Madhya Pradesh, India',
  locationHi: 'इंदौर के पास, मध्य प्रदेश, भारत',
  tagline: 'From First Booking to Final Payment.',
  taglineHi: 'पहली बुकिंग से अंतिम भुगतान तक।',
  officePhone: import.meta.env.VITE_BUSINESS_PHONE || '+919826012345',
  whatsappNumber: import.meta.env.VITE_BUSINESS_WHATSAPP || '919826012345',
  supportEmail: 'support@dhartiagrirentals.in',
  officeHours: '6:00 AM – 8:00 PM (Mon – Sun)',
  officeHoursHi: 'सुबह 6:00 – रात 8:00 (सोम – रवि)'
};
