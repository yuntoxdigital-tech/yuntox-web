/** The two halves of the X, two people, move closer until they meet: the agreement. */
export const BrandLoader = ({ message }: { message: string }) => (
  <div role="status" className="flex flex-col items-center gap-6 px-6 text-center">
    <svg aria-hidden viewBox="0 0 112 112" fill="none" className="size-28 rounded-full bg-white shadow-card">
      <circle cx="56" cy="56" r="50" strokeWidth="4" className="stroke-violet" />
      <g strokeWidth="4" strokeLinecap="round" className="origin-center animate-loader-orbit">
        <circle cx="56" cy="56" r="50" pathLength="100" strokeDasharray="16 84" className="stroke-accent" />
        <circle
          cx="56"
          cy="56"
          r="50"
          pathLength="100"
          strokeDasharray="16 84"
          strokeDashoffset="-50"
          className="stroke-primary"
        />
      </g>
      <g transform="translate(28.65 31.8) scale(1.25)" className="fill-accent-hover">
        <path
          className="animate-loader-meet-left"
          d="M0 0H8.6L9.8 .9 19.8 16V17.5L19 17.7H12L11 17ZM0 38.7 11 22 12.2 21.3H19.6L20 22.2 10 37.6 8.8 38.7Z"
        />
        <path
          className="animate-loader-meet-right"
          d="M35.3 0H43.8V.2L32.5 17 31.3 17.7H24.2L23.7 17V16.5L33.8 1.2ZM23.7 21.8 24.2 21.3H31.4L32.9 22.3 43.8 38.7H35.4L34 38Z"
        />
      </g>
    </svg>
    <span className="text-lg font-bold text-navy">{message}</span>
  </div>
);
