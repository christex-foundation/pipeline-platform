import { NotFoundBody } from '@/components/not-found-body';

/** A missing page inside the site: the layout already has the header and footer, so this adds neither. */
export default function NotFound() {
  return (
    <main>
      <NotFoundBody />
    </main>
  );
}
