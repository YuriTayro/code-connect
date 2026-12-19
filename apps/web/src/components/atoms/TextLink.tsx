import { Link, type LinkProps } from 'react-router'

const variants = {
  muted: 'text-[15px] underline hover:text-primary',
  primary: 'text-lg text-primary hover:underline',
}

type TextLinkProps = LinkProps & {
  variant?: keyof typeof variants
}

export function TextLink({ variant = 'muted', ...props }: TextLinkProps) {
  return (
    <Link
      className={`inline-flex items-center gap-3 rounded focus-visible:outline-2 focus-visible:outline-primary ${variants[variant]}`}
      {...props}
    />
  )
}
