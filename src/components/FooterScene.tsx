import type { ReactNode } from 'react';

export default function FooterScene({ children }: { children: ReactNode }) {
  return (
    <div className="dfoot-scene">
      <div className="dfoot-legal">{children}</div>
      <div className="dfoot-landscape" aria-hidden="true">
        <div className="dfoot-opening">
          <div className="dfoot-world">
            <div className="dfoot-island">
              <img
                className="dfoot-terrain"
                src="/assets/footer/footer-grass.png"
                width={1856}
                height={264}
                alt=""
                loading="lazy"
              />
              <img
                className="dfoot-moth"
                src="/assets/arena/enemy-gloom-moth-world.png"
                alt=""
                loading="lazy"
              />
              <img
                className="dfoot-beetle"
                src="/assets/arena/enemy-facet-beetle-world.png"
                alt=""
                loading="lazy"
              />
            </div>
          </div>
        </div>
        <img
          className="dfoot-pip"
          src="/pixelpip-sprite.png"
          width={256}
          height={256}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>
    </div>
  );
}
