import { useId } from 'react';

// Keep the supplied PNGs intact. Vector clipping follows the leather outline
// so the white canvas never appears over the arena, and the original ink stays sharp.
const OPEN_OUTLINE = 'M218 170 Q200 172 195 201 L194 335 L202 343 L202 691 Q190 701 193 733 L194 845 L202 856 L195 1212 L194 1355 Q194 1384 221 1387 L361 1387 L369 1379 L934 1382 Q1018 1411 1102 1383 L1690 1380 L1699 1387 L1825 1387 Q1852 1386 1853 1358 L1852 1212 L1844 1207 L1844 855 L1861 849 Q1879 855 1900 850 L1944 854 L1972 836 L2001 763 L1983 738 L1964 706 L1948 676 L1936 679 L1920 695 L1871 702 L1863 691 L1844 695 L1846 343 L1853 337 L1853 198 Q1852 173 1828 170 L1698 170 L1686 179 L1144 178 Q1118 169 1097 175 L1023 233 Q997 211 951 182 Q927 169 909 179 L581 178 Q543 174 500 181 L365 178 L359 170 Z';
const COVER_OUTLINE = 'M318 142 Q267 143 249 179 L244 231 L254 292 Q234 307 241 345 L251 412 L250 724 Q232 739 241 777 L251 827 L249 1224 Q233 1243 241 1290 L250 1344 L249 1501 Q233 1520 241 1569 L250 1616 L246 1796 Q237 1827 246 1878 Q259 1937 316 1942 L386 1930 L1527 1933 L1537 1940 L1793 1940 Q1811 1939 1812 1919 L1812 1715 L1803 1698 L1801 1195 L1820 1182 L1823 1000 L1807 979 L1801 452 L1812 447 L1812 263 Q1811 229 1779 222 L1697 222 L1675 205 L1673 166 Q1669 135 1646 133 L1469 134 L1467 145 L1430 142 L839 145 L812 165 L748 153 L623 146 L590 166 L565 145 L377 142 L363 158 Z';

export default function BookArtwork({ kind, className = '' }: { kind: 'cover' | 'open' | 'page'; className?: string }) {
  const id = `book-art-${useId().replace(/:/g, '')}`;
  const cover = kind === 'cover';
  return (
    <svg viewBox={cover ? '233 130 1593 1818' : kind === 'page' ? '190 165 834 1234' : '187 164 1820 1234'} preserveAspectRatio={kind === 'page' ? 'none' : 'xMidYMid meet'} className={className} aria-hidden="true" focusable="false">
      <defs><clipPath id={id}><path d={cover ? COVER_OUTLINE : OPEN_OUTLINE} /></clipPath></defs>
      <image href={`/assets/arena/grimoire-${cover ? 'cover' : 'open'}.png`} width="2048" height={cover ? 2048 : 1536} clipPath={`url(#${id})`} />
    </svg>
  );
}
