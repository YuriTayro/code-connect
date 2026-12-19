export function BackgroundSymbols() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <img src="/symbol.png" alt="" className="absolute top-0 left-0 w-[76px] md:w-[285px] lg:left-[7.4%] lg:w-[407px]" />
      <img
        src="/symbol.png"
        alt=""
        className="absolute right-0 bottom-0 w-[76px] md:bottom-14 md:w-[285px] lg:right-[7.4%] lg:bottom-0 lg:w-[407px]"
      />
    </div>
  )
}
