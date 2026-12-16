interface JblLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function JblLogo({ size = 'md' }: JblLogoProps) {
  const boxSize =
    size === 'sm' ? 'h-8 px-2.5 text-lg' : size === 'lg' ? 'h-11 px-3.5 text-2xl' : 'h-9 px-3 text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <span
        className={`inline-flex items-center justify-center rounded-md bg-[#FF4D00] font-display font-extrabold tracking-tight text-white leading-none shadow-sm shadow-[#FF4D00]/20 ${boxSize}`}
      >
        JBL
      </span>
      <span className="font-display text-lg font-bold tracking-wide text-[#F5F5F7] uppercase leading-none">
        Sound
      </span>
    </span>
  );
}
