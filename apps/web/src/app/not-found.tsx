import { NotFoundBody } from '@/components/not-found-body';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

/** Any address outside the site's own layout (it brings its own header and footer). */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex flex-1 items-center">
        <NotFoundBody />
      </main>
      <SiteFooter />
    </>
  );
}
