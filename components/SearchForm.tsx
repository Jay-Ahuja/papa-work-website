/** Plain GET form: submitting does a full navigation to /shop?search=… */
export function SearchForm({
  placeholder,
  className,
  inputClassName = "",
}: {
  placeholder: string;
  className: string;
  inputClassName?: string;
}) {
  return (
    <form action="/shop" method="GET" className={`max-w-[560px] flex-1 ${className}`}>
      <input
        type="text"
        name="search"
        placeholder={placeholder}
        className={`flex-1 border-2 border-r-0 border-line px-4 py-[0.65rem] font-body text-[0.9rem] font-medium outline-none ${inputClassName}`}
      />
      <button
        type="submit"
        className="cursor-pointer border-none bg-accent px-6 py-[0.65rem] font-display text-[0.85rem] font-extrabold tracking-[0.06em] text-white"
      >
        SEARCH
      </button>
    </form>
  );
}
