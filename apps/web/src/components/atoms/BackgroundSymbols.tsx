export function BackgroundSymbols() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <img src="/symbol.webp" alt="" className="absolute top-0 left-0 w-19 md:w-71 lg:left-1/12 lg:w-102" />
      <img
        src="/symbol.webp"
        alt=""
        className="absolute right-0 bottom-0 w-19 md:bottom-14 md:w-71 lg:right-1/12 lg:bottom-0 lg:w-102"
      />
    </div>
  )
}
