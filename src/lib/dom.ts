export function select<T extends HTMLElement = HTMLElement>(selector: string) {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing story control ${selector}`);
  return node;
}
export function element(id: string) {
  return select(`#${id}`);
}
