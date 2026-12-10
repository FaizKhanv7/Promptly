import { useMemo } from 'react';
import { blobatarUri } from 'blobatar/uri';

/** A blobatar face for any name. The same name always draws the same face. */
export default function BlobAvatar({ name, className = 'h-8 w-8' }: { name: string; className?: string }) {
  const src = useMemo(() => blobatarUri(name || '?', { size: 96, background: 'circle' }), [name]);
  return <img src={src} alt="" aria-hidden="true" draggable={false} className={`flex-none select-none rounded-full ${className}`} />;
}
