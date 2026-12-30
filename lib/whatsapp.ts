export function whatsappLink(number: string, text?: string) {
  return "https://wa.me/" + number + (text ? "?text=" + encodeURIComponent(text) : "");
}
