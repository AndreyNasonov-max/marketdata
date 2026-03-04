export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          accion: string
          created_at: string
          detalle: string | null
          entidad: string | null
          entidad_id: string | null
          id: string
          nivel: string
          user_id: string | null
        }
        Insert: {
          accion: string
          created_at?: string
          detalle?: string | null
          entidad?: string | null
          entidad_id?: string | null
          id?: string
          nivel?: string
          user_id?: string | null
        }
        Update: {
          accion?: string
          created_at?: string
          detalle?: string | null
          entidad?: string | null
          entidad_id?: string | null
          id?: string
          nivel?: string
          user_id?: string | null
        }
        Relationships: []
      }
      clientes: {
        Row: {
          created_at: string
          email: string | null
          fecha_registro: string
          id: string
          nombre: string
          telefono: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          fecha_registro?: string
          id?: string
          nombre: string
          telefono?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          fecha_registro?: string
          id?: string
          nombre?: string
          telefono?: string | null
        }
        Relationships: []
      }
      inventario: {
        Row: {
          fecha_actualizacion: string
          id: string
          producto_id: string
          stock: number
          sucursal: string
        }
        Insert: {
          fecha_actualizacion?: string
          id?: string
          producto_id: string
          stock?: number
          sucursal?: string
        }
        Update: {
          fecha_actualizacion?: string
          id?: string
          producto_id?: string
          stock?: number
          sucursal?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventario_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      productos: {
        Row: {
          categoria: string
          created_at: string
          descripcion: string | null
          id: string
          nombre: string
          precio: number
        }
        Insert: {
          categoria?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre: string
          precio?: number
        }
        Update: {
          categoria?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          precio?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nombre: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string
          user_id?: string
        }
        Relationships: []
      }
      reportes: {
        Row: {
          fecha_generacion: string
          id: string
          metadata: Json | null
          sync_run_id: string | null
          tipo: string
          url_archivo: string | null
        }
        Insert: {
          fecha_generacion?: string
          id?: string
          metadata?: Json | null
          sync_run_id?: string | null
          tipo?: string
          url_archivo?: string | null
        }
        Update: {
          fecha_generacion?: string
          id?: string
          metadata?: Json | null
          sync_run_id?: string | null
          tipo?: string
          url_archivo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reportes_sync_run_id_fkey"
            columns: ["sync_run_id"]
            isOneToOne: false
            referencedRelation: "sync_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_runs: {
        Row: {
          created_at: string
          date_range_end: string | null
          date_range_start: string | null
          duplicates_skipped: number
          error_message: string | null
          finished_at: string | null
          id: string
          inserted_count: number
          started_at: string
          status: string
          trigger_type: string
          updated_count: number
          validation_errors: number
        }
        Insert: {
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          duplicates_skipped?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          inserted_count?: number
          started_at?: string
          status?: string
          trigger_type?: string
          updated_count?: number
          validation_errors?: number
        }
        Update: {
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          duplicates_skipped?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          inserted_count?: number
          started_at?: string
          status?: string
          trigger_type?: string
          updated_count?: number
          validation_errors?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      ventas: {
        Row: {
          cantidad: number
          cliente_id: string | null
          created_at: string
          fecha: string
          id: string
          precio_unitario: number
          producto_id: string | null
          transaction_id: string | null
        }
        Insert: {
          cantidad?: number
          cliente_id?: string | null
          created_at?: string
          fecha?: string
          id?: string
          precio_unitario?: number
          producto_id?: string | null
          transaction_id?: string | null
        }
        Update: {
          cantidad?: number
          cliente_id?: string | null
          created_at?: string
          fecha?: string
          id?: string
          precio_unitario?: number
          producto_id?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ventas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventas_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "marketing"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "marketing"],
    },
  },
} as const
