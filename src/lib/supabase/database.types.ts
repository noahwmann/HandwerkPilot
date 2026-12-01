
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_requests": {
                  Row: {
                    "company_id": string,"created_at": string,"duration_ms": number | null,"error": string | null,"id": string,"input_text": string | null,"model": string | null,"offer_id": string | null,"output": Json | null,"prompt_version": string | null,"purged_at": string | null,"status": string,"token_usage": Json | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"created_at"?: string,"duration_ms"?: number | null,"error"?: string | null,"id"?: string,"input_text"?: string | null,"model"?: string | null,"offer_id"?: string | null,"output"?: Json | null,"prompt_version"?: string | null,"purged_at"?: string | null,"status"?: string,"token_usage"?: Json | null,"user_id"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"duration_ms"?: number | null,"error"?: string | null,"id"?: string,"input_text"?: string | null,"model"?: string | null,"offer_id"?: string | null,"output"?: Json | null,"prompt_version"?: string | null,"purged_at"?: string | null,"status"?: string,"token_usage"?: Json | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_requests_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_requests_offer_id_company_id_fkey"
      columns: ["offer_id","company_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id","company_id"]
    }
                  ]
                },"companies": {
                  Row: {
                    "bank_name": string | null,"bic": string | null,"city": string | null,"created_at": string,"email": string | null,"iban": string | null,"id": string,"logo_path": string | null,"name": string,"owner_name": string | null,"phone": string | null,"postal_code": string | null,"street": string | null,"tax_number": string | null,"updated_at": string,"vat_id": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_name"?: string | null,"bic"?: string | null,"city"?: string | null,"created_at"?: string,"email"?: string | null,"iban"?: string | null,"id"?: string,"logo_path"?: string | null,"name": string,"owner_name"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"street"?: string | null,"tax_number"?: string | null,"updated_at"?: string,"vat_id"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "bank_name"?: string | null,"bic"?: string | null,"city"?: string | null,"created_at"?: string,"email"?: string | null,"iban"?: string | null,"id"?: string,"logo_path"?: string | null,"name"?: string,"owner_name"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"street"?: string | null,"tax_number"?: string | null,"updated_at"?: string,"vat_id"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"company_members": {
                  Row: {
                    "company_id": string,"created_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"role"?: string,"user_id": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_members_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"company_settings": {
                  Row: {
                    "ai_retention_days": number,"company_id": string,"default_tax_rate": number,"next_offer_number": number,"opening_rule": string | null,"opening_threshold_m2": number | null,"payment_terms": string | null,"small_business": boolean,"small_business_note": string | null,"updated_at": string,"validity_days": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_retention_days"?: number,"company_id": string,"default_tax_rate"?: number,"next_offer_number"?: number,"opening_rule"?: string | null,"opening_threshold_m2"?: number | null,"payment_terms"?: string | null,"small_business"?: boolean,"small_business_note"?: string | null,"updated_at"?: string,"validity_days"?: number
                  }
                  Update: {
                    "ai_retention_days"?: number,"company_id"?: string,"default_tax_rate"?: number,"next_offer_number"?: number,"opening_rule"?: string | null,"opening_threshold_m2"?: number | null,"payment_terms"?: string | null,"small_business"?: boolean,"small_business_note"?: string | null,"updated_at"?: string,"validity_days"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_settings_company_id_fkey"
      columns: ["company_id"]
isOneToOne: true
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "city": string | null,"company_id": string,"company_name": string | null,"created_at": string,"email": string | null,"id": string,"name": string,"notes": string | null,"phone": string | null,"postal_code": string | null,"street": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"company_id"?: string,"company_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"street"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"company_id"?: string,"company_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"street"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"offer_items": {
                  Row: {
                    "area_kind": string | null,"calculation_trace": string | null,"company_id": string,"confirmed_at": string | null,"created_at": string,"description": string,"id": string,"offer_id": string,"position": number,"quantity": number | null,"quantity_reason": string | null,"quantity_source": string,"room_id": string | null,"service_id": string | null,"tax_rate": number | null,"unit": string,"unit_price_cents": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_kind"?: string | null,"calculation_trace"?: string | null,"company_id"?: string,"confirmed_at"?: string | null,"created_at"?: string,"description": string,"id"?: string,"offer_id": string,"position"?: number,"quantity"?: number | null,"quantity_reason"?: string | null,"quantity_source"?: string,"room_id"?: string | null,"service_id"?: string | null,"tax_rate"?: number | null,"unit": string,"unit_price_cents"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "area_kind"?: string | null,"calculation_trace"?: string | null,"company_id"?: string,"confirmed_at"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"offer_id"?: string,"position"?: number,"quantity"?: number | null,"quantity_reason"?: string | null,"quantity_source"?: string,"room_id"?: string | null,"service_id"?: string | null,"tax_rate"?: number | null,"unit"?: string,"unit_price_cents"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offer_items_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offer_items_offer_id_company_id_fkey"
      columns: ["offer_id","company_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id","company_id"]
    },{
      foreignKeyName: "offer_items_room_id_company_id_fkey"
      columns: ["room_id","company_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id","company_id"]
    },{
      foreignKeyName: "offer_items_service_id_company_id_fkey"
      columns: ["service_id","company_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id","company_id"]
    }
                  ]
                },"offer_versions": {
                  Row: {
                    "approved_at": string,"approved_by": string | null,"company_id": string,"id": string,"offer_id": string,"pdf_path": string | null,"snapshot": NonNullable<Json>,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string,"approved_by"?: string | null,"company_id": string,"id"?: string,"offer_id": string,"pdf_path"?: string | null,"snapshot": NonNullable<Json>,"version_number": number
                  }
                  Update: {
                    "approved_at"?: string,"approved_by"?: string | null,"company_id"?: string,"id"?: string,"offer_id"?: string,"pdf_path"?: string | null,"snapshot"?: NonNullable<Json>,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "offer_versions_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offer_versions_offer_id_company_id_fkey"
      columns: ["offer_id","company_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id","company_id"]
    }
                  ]
                },"offers": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string | null,"customer_id": string | null,"description": string | null,"discount_percent": number,"id": string,"offer_number": number | null,"source_request_id": string | null,"status": string,"title": string,"updated_at": string,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string | null,"discount_percent"?: number,"id"?: string,"offer_number"?: number | null,"source_request_id"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string | null,"discount_percent"?: number,"id"?: string,"offer_number"?: number | null,"source_request_id"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "offers_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offers_customer_id_company_id_fkey"
      columns: ["customer_id","company_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","company_id"]
    },{
      foreignKeyName: "offers_source_request_id_company_id_fkey"
      columns: ["source_request_id","company_id"]
isOneToOne: false
      referencedRelation: "ai_requests"
      referencedColumns: ["id","company_id"]
    }
                  ]
                },"openings": {
                  Row: {
                    "company_id": string,"count": number,"created_at": string,"height": number,"id": string,"kind": string,"room_id": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"count"?: number,"created_at"?: string,"height": number,"id"?: string,"kind": string,"room_id": string,"width": number
                  }
                  Update: {
                    "company_id"?: string,"count"?: number,"created_at"?: string,"height"?: number,"id"?: string,"kind"?: string,"room_id"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "openings_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "openings_room_id_company_id_fkey"
      columns: ["room_id","company_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id","company_id"]
    }
                  ]
                },"pilot_signups": {
                  Row: {
                    "company_name": string | null,"created_at": string,"email": string,"id": string,"message": string | null,"name": string,"trade": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_name"?: string | null,"created_at"?: string,"email": string,"id"?: string,"message"?: string | null,"name": string,"trade"?: string | null
                  }
                  Update: {
                    "company_name"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"message"?: string | null,"name"?: string,"trade"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"rooms": {
                  Row: {
                    "company_id": string,"created_at": string,"height": number | null,"height_estimate_confirmed": boolean,"height_source": string,"id": string,"length": number | null,"length_estimate_confirmed": boolean,"length_source": string,"name": string,"offer_id": string,"position": number,"width": number | null,"width_estimate_confirmed": boolean,"width_source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"created_at"?: string,"height"?: number | null,"height_estimate_confirmed"?: boolean,"height_source"?: string,"id"?: string,"length"?: number | null,"length_estimate_confirmed"?: boolean,"length_source"?: string,"name": string,"offer_id": string,"position"?: number,"width"?: number | null,"width_estimate_confirmed"?: boolean,"width_source"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"height"?: number | null,"height_estimate_confirmed"?: boolean,"height_source"?: string,"id"?: string,"length"?: number | null,"length_estimate_confirmed"?: boolean,"length_source"?: string,"name"?: string,"offer_id"?: string,"position"?: number,"width"?: number | null,"width_estimate_confirmed"?: boolean,"width_source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rooms_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rooms_offer_id_company_id_fkey"
      columns: ["offer_id","company_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id","company_id"]
    }
                  ]
                },"services": {
                  Row: {
                    "active": boolean,"company_id": string,"created_at": string,"description": string | null,"id": string,"name": string,"net_price_cents": number | null,"task_key": string | null,"tax_rate": number | null,"trade": string,"unit": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"company_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"net_price_cents"?: number | null,"task_key"?: string | null,"tax_rate"?: number | null,"trade"?: string,"unit": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"company_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"net_price_cents"?: number | null,"task_key"?: string | null,"tax_rate"?: number | null,"trade"?: string,"unit"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "approve_offer":
{ Args: { "p_expected_updated_at": string,"p_offer_id": string,"p_snapshot": Json }; Returns: {
              "offer_number": number,"version_id": string,"version_number": number
            }[]
                           },
"create_company":
{ Args: { "p_name": string }; Returns: string
                           },
"purge_expired_ai_requests":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"save_offer_draft":
{ Args: { "p_expected_updated_at": string,"p_offer_id": string,"p_payload": Json }; Returns: string
                           },
"set_version_pdf":
{ Args: { "p_path": string,"p_version_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
