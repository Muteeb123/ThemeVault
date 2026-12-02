import Header from './Header';
import Footer from './Footer';

/** Public site frame: skip link, header, main landmark and footer. Not used by /admin. */
export default function SiteChrome({ children }) {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
