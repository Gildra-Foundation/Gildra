/** Let the first screen paint before allocating animated weather layers.
 * Client navigation may mount the scene after the document has loaded. */
export function deferWeather(element: HTMLElement) {
  let paint = 0;
  const reveal = () => {
    paint = requestAnimationFrame(() => {
      paint = requestAnimationFrame(() => element.setAttribute("data-weather-ready", ""));
    });
  };
  if (document.readyState === "complete") reveal();
  else window.addEventListener("load", reveal, { once: true });
  return () => {
    window.removeEventListener("load", reveal);
    cancelAnimationFrame(paint);
    element.removeAttribute("data-weather-ready");
  };
}
