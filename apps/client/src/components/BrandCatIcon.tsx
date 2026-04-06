import SvgIcon, { type SvgIconProps } from "@mui/material/SvgIcon";

export function BrandCatIcon(props: SvgIconProps) {
  return (
    <SvgIcon viewBox="0 0 96 96" {...props}>
      <path fill="#F28938" d="M18 34 28 10l12 24H18Z" />
      <path fill="#F28938" d="M56 34 68 10l10 24H56Z" />
      <path fill="#F6B386" d="M26 30 29 18l7 12h-10Z" />
      <path fill="#F6B386" d="M60 30 67 18l3 12H60Z" />
      <circle cx="48" cy="54" r="29" fill="#F28938" />
      <ellipse cx="28" cy="58" rx="15" ry="9" fill="#F6B386" opacity="0.85" />
      <ellipse cx="68" cy="58" rx="15" ry="9" fill="#F6B386" opacity="0.85" />
      <circle cx="37" cy="43" r="6.5" fill="#2E2A28" />
      <circle cx="59" cy="43" r="6.5" fill="#2E2A28" />
      <circle cx="39.5" cy="40.5" r="2.1" fill="#fff" />
      <circle cx="61.5" cy="40.5" r="2.1" fill="#fff" />
      <path
        d="M47 53h2.2c.4 0 .7.4.5.8l-1.6 2.6a.6.6 0 0 1-1 0l-1.6-2.6c-.2-.4.1-.8.5-.8Z"
        fill="#D16D2A"
      />
      <path
        d="M48 57.5v2.3M48 59.8c-1.3 0-2.7 1.1-4.2 2.7M48 59.8c1.3 0 2.7 1.1 4.2 2.7"
        fill="none"
        stroke="#2E2A28"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
      <path
        d="M10 47h21M8 54h20M10 61h21M65 47h21M67 54h20M65 61h21"
        fill="none"
        stroke="#6E5548"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </SvgIcon>
  );
}
