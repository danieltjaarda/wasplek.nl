import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wasplek beheer",
  description: "Product management dashboard",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Hide the main site header, footer, cart, popups etc. 
          and override cursor + body styles for admin */}
      <style>{`
        /* Hide main site chrome completely */
        body > div > header,
        body > div > footer,
        body > div > main > header,
        body > div > main > footer,
        body > div > aside,
        [class*="FloatingWhatsApp"],
        [class*="EmailPopup"],
        [class*="CookieBanner"],
        [class*="Cart"],
        header[class],
        footer[class],
        /* WhatsApp floating button */
        [aria-label*="WhatsApp"],
        button[aria-label*="WhatsApp"],
        /* Email popup / korting popup */
        button[aria-label*="korting"],
        button[aria-label*="popup"],
        /* Generic floating elements from main site */
        div[style*="position: fixed"]:not(.admin-root *):not([class*="admin"]) {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
        body {
          background: #f6f6f7 !important;
          cursor: default !important;
          overflow-x: hidden;
          padding-top: 0 !important;
          margin: 0 !important;
        }
        body * {
          cursor: inherit !important;
        }
        body a, body button, body [role="button"] {
          cursor: pointer !important;
        }
        body input, body textarea, body select {
          cursor: text !important;
        }
        /* Override the main site's pt padding */
        main.flex-1 {
          padding-top: 0 !important;
        }
      `}</style>
      {children}
    </>
  );
}
