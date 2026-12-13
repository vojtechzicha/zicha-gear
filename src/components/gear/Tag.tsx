export function Tag({ children, sm }: { children: React.ReactNode; sm?: boolean }) {
  return <span className={sm ? 'tape sm' : 'tape'}>{children}</span>
}
