// Shared option lists. Values are stable keys stored in the database; labels are shown in the admin and the app.
type L = { en: string; cs: string }
const opt = (value: string, en: string, cs: string) => ({ value, label: { en, cs } as L })

export const ITEM_KINDS = [
  opt('device', 'Device', 'Zařízení'),
  opt('cable', 'Cable', 'Kabel'),
  opt('accessory', 'Accessory', 'Příslušenství'),
]

export const ITEM_STATUSES = [
  opt('in_use', 'In use', 'Používá se'),
  opt('spare', 'Spare', 'Záložní'),
  opt('stored', 'Stored away', 'Uskladněno'),
  opt('lent', 'Lent out', 'Půjčeno'),
  opt('repair', 'In repair', 'V opravě'),
  opt('sold', 'Sold', 'Prodáno'),
  opt('disposed', 'Disposed of', 'Vyhozeno'),
  opt('lost', 'Lost', 'Ztraceno'),
]

export const CATEGORIES = [
  opt('tv', 'TV', 'Televize'),
  opt('console', 'Game console', 'Herní konzole'),
  opt('streamer', 'Streaming box', 'Přehrávač'),
  opt('audio', 'Audio', 'Audio'),
  opt('av', 'AV switching', 'AV přepínání'),
  opt('network', 'Network', 'Síť'),
  opt('computer', 'Computer', 'Počítač'),
  opt('phone', 'Phone and tablet', 'Telefon a tablet'),
  opt('storage', 'Storage and NAS', 'Úložiště a NAS'),
  opt('smart_home', 'Smart home', 'Chytrá domácnost'),
  opt('appliance', 'Appliance', 'Spotřebič'),
  opt('peripheral', 'Peripheral', 'Periferie'),
  opt('power', 'Power', 'Napájení'),
  opt('remote', 'Remote', 'Ovladač'),
  opt('cable', 'Cable', 'Kabel'),
  opt('other', 'Other', 'Ostatní'),
]

export const PLACE_KINDS = [
  opt('site', 'Home', 'Domácnost'),
  opt('room', 'Room', 'Místnost'),
  opt('spot', 'Spot', 'Místo'),
  opt('container', 'Box or shelf', 'Krabice nebo police'),
]

export const MEDIA = [
  opt('hdmi', 'HDMI', 'HDMI'),
  opt('earc', 'HDMI eARC', 'HDMI eARC'),
  opt('ethernet', 'Ethernet', 'Ethernet'),
  opt('usb', 'USB', 'USB'),
  opt('rs232', 'RS-232', 'RS-232'),
  opt('audio', 'Audio', 'Audio'),
  opt('optical', 'Optical', 'Optický'),
  opt('power', 'Power', 'Napájení'),
  opt('other', 'Other', 'Jiné'),
]

export const PORT_TYPES = MEDIA

export const NETWORKS = [
  opt('default', 'Default', 'Default'),
  opt('iot', 'IoT', 'IoT'),
  opt('family', 'Family', 'Family'),
  opt('guest', 'Guest', 'Guest'),
]

export const DOC_KINDS = [
  opt('invoice', 'Invoice', 'Faktura'),
  opt('receipt', 'Receipt', 'Účtenka'),
  opt('warranty', 'Warranty card', 'Záruční list'),
  opt('manual', 'Manual', 'Návod'),
  opt('photo', 'Photo', 'Fotka'),
  opt('other', 'Other', 'Jiné'),
]

export const SERVICE_KINDS = [
  opt('claim', 'Warranty claim', 'Reklamace'),
  opt('repair', 'Repair', 'Oprava'),
  opt('firmware', 'Firmware update', 'Aktualizace firmwaru'),
  opt('battery', 'Battery', 'Baterie'),
  opt('maintenance', 'Maintenance', 'Údržba'),
  opt('note', 'Note', 'Poznámka'),
]

export const SOURCES = [
  opt('manual', 'Entered by hand', 'Zadáno ručně'),
  opt('seed', 'Home map', 'Mapa domácnosti'),
  opt('alza', 'Alza', 'Alza'),
  opt('mail', 'Mail', 'Pošta'),
  opt('fakturoid', 'Fakturoid', 'Fakturoid'),
  opt('ynab', 'YNAB', 'YNAB'),
  opt('unifi', 'UniFi', 'UniFi'),
]

export const INVENTORY_RESULTS = [
  opt('found', 'Found', 'Nalezeno'),
  opt('missing', 'Missing', 'Chybí'),
  opt('moved_here', 'Found here, moved in', 'Nalezeno zde, přesunuto'),
  opt('new', 'New, added', 'Nové, přidáno'),
]

export const values = (o: { value: string }[]) => o.map((x) => x.value)
