import './globals.css';

export const metadata = {
  title: 'متجري الإلكتروني',
  description: 'متجر إلكتروني متكامل',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
