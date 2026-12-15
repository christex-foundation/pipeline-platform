import { Dit } from './brand/dit';

/** A person's round picture, or Dit's face when they have none. Decorative: the name sits next to it. */
export function Avatar({
  src,
  size,
  className = '',
}: {
  src?: string | null;
  size: number;
  className?: string;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper-3 ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- small avatars from our own route or the sign-in provider
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      ) : (
        <Dit crop="face" className="size-[78%] translate-y-[4%]" />
      )}
    </span>
  );
}
