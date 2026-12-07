import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

export function MotionImage({
  src,
  className = "",
  onLoad,
  onError,
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [loadedSource, setLoadedSource] = useState<string | undefined>();
  useEffect(() => {
    if (ref.current?.complete) setLoadedSource(src);
  }, [src]);
  return (
    <img
      {...props}
      ref={ref}
      src={src}
      className={`motion-image ${className}`}
      data-loading={loadedSource !== src}
      onLoad={(event) => {
        setLoadedSource(src);
        onLoad?.(event);
      }}
      onError={(event) => {
        setLoadedSource(src);
        event.currentTarget.style.visibility = "hidden";
        onError?.(event);
      }}
    />
  );
}
