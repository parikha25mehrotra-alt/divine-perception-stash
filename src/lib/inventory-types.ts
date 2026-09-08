export type MaterialCategory =
  | 'main_fabric' | 'inner_fabric' | 'closure_fabric' | 'band_fabric'
  | 'closure_band_fabric' | 'band_elastic' | 'foldover_elastic'
  | 'rings' | 'sliders' | 'hooks' | 'eyes'
  | 'thread' | 'sticker_bra' | 'sticker_brief'
  | 'box' | 'courier_bag' | 'packaging_bag' | 'fabric_label'

export type MaterialGroup = 'fabric' | 'elastics' | 'hardware' | 'threads' | 'stickers' | 'packaging'

export const CATEGORY_GROUP: Record<MaterialCategory, MaterialGroup> = {
  main_fabric: 'fabric', inner_fabric: 'fabric', closure_fabric: 'fabric',
  band_fabric: 'fabric', closure_band_fabric: 'fabric',
  foldover_elastic: 'elastics', band_elastic: 'elastics',
  rings: 'hardware', sliders: 'hardware', hooks: 'hardware', eyes: 'hardware',
  thread: 'threads',
  sticker_bra: 'stickers', sticker_brief: 'stickers',
  box: 'packaging', courier_bag: 'packaging', packaging_bag: 'packaging', fabric_label: 'packaging',
}

export interface Material {
  id: number
  name: string
  category: MaterialCategory
  unit: 'cm' | 'cm2' | 'count'
  quantity: number
  lowStockThreshold: number
  supplierName: string
  supplierPhone: string
  costPerUnit: number
}

export interface DesignConfig {
  id: number
  name: string
  notes: string
  mainFabricId: number
  innerFabricId: number
  closureFabricId: number
  bandFabricId: number
  foldoverElasticId: number
  bandElasticId: number
  platforms: string[]
  active: boolean
}

export interface Order {
  id: string
  timestamp: string
  designId: number
  designName: string
  productType: 'bra' | 'brief'
  size: string
  quantity: number
  platform: string
  notes: string
  fabricUsed: number
}

export interface WebhookLog {
  id: string
  timestamp: string
  designId: number
  action: string
  status: 'pending' | 'sent' | 'failed'
  payload: string
}

export interface PlatformConfig {
  name: string
  type: 'marketplace' | 'webstore'
  active: boolean
  placeholder: number   // static listing stock (marketplaces show this qty)
  hardStop: number       // units: if yield < hardStop × max_size, deactivate listing
}

export interface AppSettings {
  webhookUrl: string
  webhookToken: string
  platforms: PlatformConfig[]
}

export type AlertTier = 'healthy' | 'brief_low' | 'critical'
