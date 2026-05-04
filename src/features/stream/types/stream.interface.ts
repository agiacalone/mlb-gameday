export interface Bitrate {
  '192'
  '450'
  '800'
  '1200'
  '1800'
  '2500'
  '3500'
  '5600'
}

/** Audio streams carry no bitrate; use 0 as a sentinel. */
export type StreamBitrate = 0 | Bitrate

export interface Stream {
  bitrate: StreamBitrate
  expiresAt: Date
  id: number
  mediaId: string
  title: string
  url: string
}
