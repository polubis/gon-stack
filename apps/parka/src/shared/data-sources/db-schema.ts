export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          color: string;
          icon: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          icon?: string;
          id: string;
          name: string;
          user_id: string;
        };
        Update: {
          color?: string;
          icon?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      device_profiles: {
        Row: {
          avatar: string | null;
          custom_name: string | null;
          device_id: string;
          photo_updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar?: string | null;
          custom_name?: string | null;
          device_id: string;
          photo_updated_at?: string | null;
          user_id: string;
        };
        Update: {
          avatar?: string | null;
          custom_name?: string | null;
          device_id?: string;
          photo_updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      expenses: {
        Row: {
          amount: number;
          category_id: string | null;
          date: string;
          device_browser: string | null;
          device_id: string | null;
          device_model: string | null;
          device_name: string | null;
          device_os: string | null;
          device_screen: string | null;
          device_type: string | null;
          id: string;
          is_bill: boolean;
          merchant: string;
          occurrence_date: string | null;
          payment_method: string;
          recurring_id: string | null;
          source: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number;
          category_id?: string | null;
          date: string;
          device_browser?: string | null;
          device_id?: string | null;
          device_model?: string | null;
          device_name?: string | null;
          device_os?: string | null;
          device_screen?: string | null;
          device_type?: string | null;
          id: string;
          is_bill?: boolean;
          merchant: string;
          occurrence_date?: string | null;
          payment_method?: string;
          recurring_id?: string | null;
          source?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          category_id?: string | null;
          date?: string;
          device_browser?: string | null;
          device_id?: string | null;
          device_model?: string | null;
          device_name?: string | null;
          device_os?: string | null;
          device_screen?: string | null;
          device_type?: string | null;
          id?: string;
          is_bill?: boolean;
          merchant?: string;
          occurrence_date?: string | null;
          payment_method?: string;
          recurring_id?: string | null;
          source?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'expenses_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'expenses_recurring_fk';
            columns: ['user_id', 'recurring_id'];
            isOneToOne: false;
            referencedRelation: 'recurring_expenses';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      field_suggestions: {
        Row: {
          field: string;
          last_used: string | null;
          use_count: number;
          user_id: string;
          value: string;
          value_key: string;
        };
        ComputedFields: never;
        Insert: {
          field: string;
          last_used?: string | null;
          use_count?: number;
          user_id: string;
          value: string;
          value_key?: never;
        };
        Update: {
          field?: string;
          last_used?: string | null;
          use_count?: number;
          user_id?: string;
          value?: string;
          value_key?: never;
        };
        Relationships: [];
      };
      finance_tours: {
        Row: {
          expires_at: string;
          finished_at: string;
          outcome: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          expires_at?: string;
          finished_at?: string;
          outcome: string;
          user_id: string;
        };
        Update: {
          expires_at?: string;
          finished_at?: string;
          outcome?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      knowledge_catalogs: {
        Row: {
          category_id: string | null;
          created_at: string;
          description: string;
          id: string;
          name: string;
          position: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          name: string;
          position?: number;
          user_id: string;
        };
        Update: {
          category_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          position?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_catalogs_user_id_category_id_fkey';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_categories';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_categories: {
        Row: {
          color: string;
          created_at: string;
          id: string;
          name: string;
          position: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          created_at?: string;
          id?: string;
          name: string;
          position?: number;
          user_id: string;
        };
        Update: {
          color?: string;
          created_at?: string;
          id?: string;
          name?: string;
          position?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      knowledge_exam_results: {
        Row: {
          attempt: number;
          created_at: string;
          duration_ms: number;
          exam_index: number;
          id: string;
          reel_id: string;
          reel_owner: string;
          score: number;
          session_id: string;
          timed_out: boolean;
          total: number;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          attempt: number;
          created_at?: string;
          duration_ms: number;
          exam_index: number;
          id?: string;
          reel_id: string;
          reel_owner: string;
          score: number;
          session_id: string;
          timed_out?: boolean;
          total: number;
          user_id?: string | null;
        };
        Update: {
          attempt?: number;
          created_at?: string;
          duration_ms?: number;
          exam_index?: number;
          id?: string;
          reel_id?: string;
          reel_owner?: string;
          score?: number;
          session_id?: string;
          timed_out?: boolean;
          total?: number;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_exam_results_reel_owner_reel_id_fkey';
            columns: ['reel_owner', 'reel_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_reels';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_reel_progress: {
        Row: {
          completed_at: string;
          reel_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          reel_id: string;
          user_id: string;
        };
        Update: {
          completed_at?: string;
          reel_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_reel_progress_user_id_reel_id_fkey';
            columns: ['user_id', 'reel_id'];
            isOneToOne: true;
            referencedRelation: 'knowledge_reels';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_reels: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          media_kind: string | null;
          media_path: string | null;
          position: number;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          media_kind?: string | null;
          media_path?: string | null;
          position?: number;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          media_kind?: string | null;
          media_path?: string | null;
          position?: number;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_reels_user_id_topic_id_fkey';
            columns: ['user_id', 'topic_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_topics';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_share_items: {
        Row: {
          catalog_id: string | null;
          reel_id: string | null;
          share_id: string;
          topic_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          catalog_id?: string | null;
          reel_id?: string | null;
          share_id: string;
          topic_id?: string | null;
          user_id: string;
        };
        Update: {
          catalog_id?: string | null;
          reel_id?: string | null;
          share_id?: string;
          topic_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_share_items_user_id_catalog_id_fkey';
            columns: ['user_id', 'catalog_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_catalogs';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'knowledge_share_items_user_id_reel_id_fkey';
            columns: ['user_id', 'reel_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_reels';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'knowledge_share_items_user_id_share_id_fkey';
            columns: ['user_id', 'share_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_shares';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'knowledge_share_items_user_id_topic_id_fkey';
            columns: ['user_id', 'topic_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_topics';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_share_progress: {
        Row: {
          completed_at: string;
          id: string;
          reel_id: string;
          reel_owner: string;
          session_id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          id?: string;
          reel_id: string;
          reel_owner: string;
          session_id: string;
          user_id?: string | null;
        };
        Update: {
          completed_at?: string;
          id?: string;
          reel_id?: string;
          reel_owner?: string;
          session_id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_share_progress_reel_owner_reel_id_fkey';
            columns: ['reel_owner', 'reel_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_reels';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_share_ratings: {
        Row: {
          category: string;
          id: string;
          rated_at: string;
          reel_id: string;
          reel_owner: string;
          session_id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          id?: string;
          rated_at?: string;
          reel_id: string;
          reel_owner: string;
          session_id: string;
          user_id?: string | null;
        };
        Update: {
          category?: string;
          id?: string;
          rated_at?: string;
          reel_id?: string;
          reel_owner?: string;
          session_id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_share_ratings_reel_owner_reel_id_fkey';
            columns: ['reel_owner', 'reel_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_reels';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_shares: {
        Row: {
          created_at: string;
          expires_at: string | null;
          failed_attempts: number;
          has_password: boolean | null;
          id: string;
          locked_until: string | null;
          max_views: number | null;
          name: string;
          password_hash: string | null;
          slug: string;
          updated_at: string;
          user_id: string;
          view_count: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expires_at?: string | null;
          failed_attempts?: number;
          has_password?: never;
          id?: string;
          locked_until?: string | null;
          max_views?: number | null;
          name: string;
          password_hash?: string | null;
          slug: string;
          updated_at?: string;
          user_id: string;
          view_count?: number;
        };
        Update: {
          created_at?: string;
          expires_at?: string | null;
          failed_attempts?: number;
          has_password?: never;
          id?: string;
          locked_until?: string | null;
          max_views?: number | null;
          name?: string;
          password_hash?: string | null;
          slug?: string;
          updated_at?: string;
          user_id?: string;
          view_count?: number;
        };
        Relationships: [];
      };
      knowledge_tags: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      knowledge_topic_tags: {
        Row: {
          tag_id: string;
          topic_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          tag_id: string;
          topic_id: string;
          user_id: string;
        };
        Update: {
          tag_id?: string;
          topic_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_topic_tags_user_id_tag_id_fkey';
            columns: ['user_id', 'tag_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_tags';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'knowledge_topic_tags_user_id_topic_id_fkey';
            columns: ['user_id', 'topic_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_topics';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      knowledge_topics: {
        Row: {
          catalog_id: string;
          created_at: string;
          description: string;
          id: string;
          in_backlog: boolean;
          position: number;
          study_day: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          catalog_id: string;
          created_at?: string;
          description?: string;
          id?: string;
          in_backlog?: boolean;
          position?: number;
          study_day?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          catalog_id?: string;
          created_at?: string;
          description?: string;
          id?: string;
          in_backlog?: boolean;
          position?: number;
          study_day?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'knowledge_topics_user_id_catalog_id_fkey';
            columns: ['user_id', 'catalog_id'];
            isOneToOne: false;
            referencedRelation: 'knowledge_catalogs';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      limits: {
        Row: {
          alert_at: number;
          alert_at80: boolean;
          amount: number;
          category_id: string | null;
          delivery: string;
          id: string;
          scope: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          alert_at?: number;
          alert_at80?: boolean;
          amount?: number;
          category_id?: string | null;
          delivery?: string;
          id: string;
          scope: string;
          user_id: string;
        };
        Update: {
          alert_at?: number;
          alert_at80?: boolean;
          amount?: number;
          category_id?: string | null;
          delivery?: string;
          id?: string;
          scope?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'limits_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      mcp_tokens: {
        Row: {
          created_at: string;
          expires_at: string | null;
          id: string;
          last_used_at: string | null;
          name: string;
          revoked_at: string | null;
          rotated_at: string | null;
          token_hash: string;
          token_hint: string;
          token_tail: string;
          ttl_days: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          last_used_at?: string | null;
          name: string;
          revoked_at?: string | null;
          rotated_at?: string | null;
          token_hash: string;
          token_hint: string;
          token_tail: string;
          ttl_days?: number | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          last_used_at?: string | null;
          name?: string;
          revoked_at?: string | null;
          rotated_at?: string | null;
          token_hash?: string;
          token_hint?: string;
          token_tail?: string;
          ttl_days?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      mcp_upload_tickets: {
        Row: {
          claimed_at: string | null;
          created_at: string;
          expires_at: string;
          finished_at: string | null;
          mcp_token_id: string | null;
          mime: string;
          name: string;
          task_id: string;
          ticket_hash: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          claimed_at?: string | null;
          created_at?: string;
          expires_at: string;
          finished_at?: string | null;
          mcp_token_id?: string | null;
          mime: string;
          name: string;
          task_id: string;
          ticket_hash: string;
          user_id: string;
        };
        Update: {
          claimed_at?: string | null;
          created_at?: string;
          expires_at?: string;
          finished_at?: string | null;
          mcp_token_id?: string | null;
          mime?: string;
          name?: string;
          task_id?: string;
          ticket_hash?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'mcp_upload_tickets_mcp_token_id_fkey';
            columns: ['mcp_token_id'];
            isOneToOne: false;
            referencedRelation: 'mcp_tokens';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_preferences: {
        Row: {
          email: boolean;
          limit_alerts: boolean;
          limit_warnings: boolean;
          push: boolean;
          receipt_confirmations: boolean;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          email?: boolean;
          limit_alerts?: boolean;
          limit_warnings?: boolean;
          push?: boolean;
          receipt_confirmations?: boolean;
          user_id: string;
        };
        Update: {
          email?: boolean;
          limit_alerts?: boolean;
          limit_warnings?: boolean;
          push?: boolean;
          receipt_confirmations?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          kind: string;
          payload: NonNullable<Json>;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          id: string;
          kind: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profile_avatars: {
        Row: {
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          updated_at?: string;
          user_id: string;
        };
        Update: {
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string;
          name?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          p256dh: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          p256dh: string;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          p256dh?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      receipt_items: {
        Row: {
          category_id: string;
          discount: number;
          expense_id: string;
          id: string;
          name: string;
          quantity: number;
          unit_price: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          discount?: number;
          expense_id: string;
          id: string;
          name: string;
          quantity?: number;
          unit_price?: number;
          user_id: string;
        };
        Update: {
          category_id?: string;
          discount?: number;
          expense_id?: string;
          id?: string;
          name?: string;
          quantity?: number;
          unit_price?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'receipt_items_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'receipt_items_user_id_expense_id_fkey';
            columns: ['user_id', 'expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      receipt_scans: {
        Row: {
          created_at: string;
          id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [];
      };
      recurring_expenses: {
        Row: {
          active: boolean;
          category_id: string | null;
          cost: number;
          end_date: string | null;
          id: string;
          interval: string;
          last_materialized_date: string | null;
          name: string;
          payment_method: string;
          start_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          category_id?: string | null;
          cost?: number;
          end_date?: string | null;
          id: string;
          interval?: string;
          last_materialized_date?: string | null;
          name: string;
          payment_method?: string;
          start_date: string;
          user_id: string;
        };
        Update: {
          active?: boolean;
          category_id?: string | null;
          cost?: number;
          end_date?: string | null;
          id?: string;
          interval?: string;
          last_materialized_date?: string | null;
          name?: string;
          payment_method?: string;
          start_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recurring_expenses_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      recurring_items: {
        Row: {
          category_id: string;
          discount: number;
          id: string;
          name: string;
          quantity: number;
          recurring_id: string;
          unit_price: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          discount?: number;
          id: string;
          name: string;
          quantity?: number;
          recurring_id: string;
          unit_price?: number;
          user_id: string;
        };
        Update: {
          category_id?: string;
          discount?: number;
          id?: string;
          name?: string;
          quantity?: number;
          recurring_id?: string;
          unit_price?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recurring_items_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'recurring_items_user_id_recurring_id_fkey';
            columns: ['user_id', 'recurring_id'];
            isOneToOne: false;
            referencedRelation: 'recurring_expenses';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      time_categories: {
        Row: {
          color: string;
          icon: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          icon?: string;
          id: string;
          name: string;
          user_id: string;
        };
        Update: {
          color?: string;
          icon?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      time_priorities: {
        Row: {
          id: string;
          name: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          name: string;
          user_id: string;
          value: number;
        };
        Update: {
          id?: string;
          name?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [];
      };
      time_recurring: {
        Row: {
          active: boolean;
          at: string | null;
          category_id: string;
          description: string | null;
          end_date: string | null;
          id: string;
          interval: string;
          last_materialized_date: string | null;
          priority_id: string;
          start_date: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          at?: string | null;
          category_id: string;
          description?: string | null;
          end_date?: string | null;
          id: string;
          interval?: string;
          last_materialized_date?: string | null;
          priority_id: string;
          start_date: string;
          title: string;
          user_id: string;
        };
        Update: {
          active?: boolean;
          at?: string | null;
          category_id?: string;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          interval?: string;
          last_materialized_date?: string | null;
          priority_id?: string;
          start_date?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'time_recurring_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'time_categories';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'time_recurring_priority_fk';
            columns: ['user_id', 'priority_id'];
            isOneToOne: false;
            referencedRelation: 'time_priorities';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      time_statuses: {
        Row: {
          id: string;
          name: string;
          position: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          name: string;
          position: number;
          user_id: string;
        };
        Update: {
          id?: string;
          name?: string;
          position?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      time_task_attachments: {
        Row: {
          created_at: string;
          id: string;
          mime: string;
          name: string;
          size: number;
          status: string;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          mime: string;
          name: string;
          size: number;
          status?: string;
          task_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          mime?: string;
          name?: string;
          size?: number;
          status?: string;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'time_task_attachments_task_fk';
            columns: ['user_id', 'task_id'];
            isOneToOne: false;
            referencedRelation: 'time_tasks';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      time_task_comments: {
        Row: {
          body: string;
          bot_name: string | null;
          bot_ref: string | null;
          created_at: string;
          edited_at: string | null;
          id: string;
          mcp_token_id: string | null;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          bot_name?: string | null;
          bot_ref?: string | null;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          mcp_token_id?: string | null;
          task_id: string;
          user_id: string;
        };
        Update: {
          body?: string;
          bot_name?: string | null;
          bot_ref?: string | null;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          mcp_token_id?: string | null;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'time_task_comments_mcp_token_id_fkey';
            columns: ['mcp_token_id'];
            isOneToOne: false;
            referencedRelation: 'mcp_tokens';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'time_task_comments_task_fk';
            columns: ['user_id', 'task_id'];
            isOneToOne: false;
            referencedRelation: 'time_tasks';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      time_task_history: {
        Row: {
          bot_name: string | null;
          bot_ref: string | null;
          created_at: string;
          field: string | null;
          id: string;
          kind: string;
          mcp_token_id: string | null;
          new_value: string | null;
          old_value: string | null;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bot_name?: string | null;
          bot_ref?: string | null;
          created_at?: string;
          field?: string | null;
          id?: string;
          kind: string;
          mcp_token_id?: string | null;
          new_value?: string | null;
          old_value?: string | null;
          task_id: string;
          user_id: string;
        };
        Update: {
          bot_name?: string | null;
          bot_ref?: string | null;
          created_at?: string;
          field?: string | null;
          id?: string;
          kind?: string;
          mcp_token_id?: string | null;
          new_value?: string | null;
          old_value?: string | null;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'time_task_history_mcp_token_id_fkey';
            columns: ['mcp_token_id'];
            isOneToOne: false;
            referencedRelation: 'mcp_tokens';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'time_task_history_task_fk';
            columns: ['user_id', 'task_id'];
            isOneToOne: false;
            referencedRelation: 'time_tasks';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      time_task_keys: {
        Row: {
          last_number: number;
          prefix: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          last_number?: number;
          prefix: string;
          user_id: string;
        };
        Update: {
          last_number?: number;
          prefix?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      time_tasks: {
        Row: {
          at: string | null;
          category_id: string;
          created_at: string;
          day: string | null;
          description: string | null;
          device_browser: string | null;
          device_id: string | null;
          device_model: string | null;
          device_name: string | null;
          device_os: string | null;
          device_screen: string | null;
          device_type: string | null;
          done: boolean;
          id: string;
          in_progress: boolean;
          key: string;
          occurrence_date: string | null;
          priority_id: string;
          recurring_id: string | null;
          status_id: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          at?: string | null;
          category_id: string;
          created_at?: string;
          day?: string | null;
          description?: string | null;
          device_browser?: string | null;
          device_id?: string | null;
          device_model?: string | null;
          device_name?: string | null;
          device_os?: string | null;
          device_screen?: string | null;
          device_type?: string | null;
          done?: boolean;
          id: string;
          in_progress?: boolean;
          key: string;
          occurrence_date?: string | null;
          priority_id: string;
          recurring_id?: string | null;
          status_id?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          at?: string | null;
          category_id?: string;
          created_at?: string;
          day?: string | null;
          description?: string | null;
          device_browser?: string | null;
          device_id?: string | null;
          device_model?: string | null;
          device_name?: string | null;
          device_os?: string | null;
          device_screen?: string | null;
          device_type?: string | null;
          done?: boolean;
          id?: string;
          in_progress?: boolean;
          key?: string;
          occurrence_date?: string | null;
          priority_id?: string;
          recurring_id?: string | null;
          status_id?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'time_tasks_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'time_categories';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'time_tasks_priority_fk';
            columns: ['user_id', 'priority_id'];
            isOneToOne: false;
            referencedRelation: 'time_priorities';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'time_tasks_recurring_fk';
            columns: ['user_id', 'recurring_id'];
            isOneToOne: false;
            referencedRelation: 'time_recurring';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'time_tasks_status_fk';
            columns: ['user_id', 'status_id'];
            isOneToOne: false;
            referencedRelation: 'time_statuses';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
      time_templates: {
        Row: {
          at: string | null;
          category_id: string;
          created_at: string;
          description: string | null;
          id: string;
          priority_id: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          at?: string | null;
          category_id: string;
          created_at?: string;
          description?: string | null;
          id: string;
          priority_id: string;
          title: string;
          user_id: string;
        };
        Update: {
          at?: string | null;
          category_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          priority_id?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'time_templates_category_fk';
            columns: ['user_id', 'category_id'];
            isOneToOne: false;
            referencedRelation: 'time_categories';
            referencedColumns: ['user_id', 'id'];
          },
          {
            foreignKeyName: 'time_templates_priority_fk';
            columns: ['user_id', 'priority_id'];
            isOneToOne: false;
            referencedRelation: 'time_priorities';
            referencedColumns: ['user_id', 'id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_receipt_scan: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      insert_recurring_expenses: {
        Args: { p_days: string[]; p_rule_id: string };
        Returns: string[];
      };
      knowledge_exam_access: {
        Args: { p_password: string; p_reel: string; p_slug: string };
        Returns: Json;
      };
      knowledge_demo_create: {
        Args: { p_course: Json };
        Returns: Json;
      };
      knowledge_exam_attempts: {
        Args: {
          p_exam: number;
          p_password?: string;
          p_reel: string;
          p_session: string;
          p_slug?: string;
        };
        Returns: Json;
      };
      knowledge_exam_limit: {
        Args: { p_body: string; p_exam: number };
        Returns: number;
      };
      knowledge_exam_submit: {
        Args: {
          p_duration_ms: number;
          p_exam: number;
          p_password: string;
          p_reel: string;
          p_score: number;
          p_session: string;
          p_slug: string;
          p_timed_out: boolean;
          p_total: number;
        };
        Returns: Json;
      };
      knowledge_share_open: {
        Args: { p_password?: string; p_slug: string };
        Returns: Json;
      };
      knowledge_share_progress_read: {
        Args: { p_reels: string[]; p_session: string };
        Returns: Json;
      };
      knowledge_share_progress_set: {
        Args: {
          p_done: boolean;
          p_password: string;
          p_reel: string;
          p_session: string;
          p_slug: string;
        };
        Returns: Json;
      };
      knowledge_share_rating_read: {
        Args: { p_reels: string[]; p_session: string };
        Returns: Json;
      };
      knowledge_share_rating_set: {
        Args: {
          p_category: string;
          p_password: string;
          p_reel: string;
          p_session: string;
          p_slug: string;
        };
        Returns: Json;
      };
      knowledge_share_save: {
        Args: {
          p_catalogs: string[];
          p_expires_at: string;
          p_id: string;
          p_max_views: number;
          p_name: string;
          p_password: string;
          p_password_mode: string;
          p_reels: string[];
          p_reset_views: boolean;
          p_slug: string;
          p_topics: string[];
        };
        Returns: string;
      };
      mcp_add_task_comment: {
        Args: { p_body: string; p_task_id: string; p_token: string };
        Returns: Json;
      };
      mcp_authenticate: { Args: { p_token: string }; Returns: boolean };
      mcp_claim_upload: { Args: { p_ticket: string }; Returns: Json };
      mcp_create_category: {
        Args: {
          p_color: string;
          p_icon: string;
          p_name: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_create_knowledge_catalog: {
        Args: {
          p_category_id?: string;
          p_description?: string;
          p_name: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_create_knowledge_category: {
        Args: { p_color?: string; p_name: string; p_token: string };
        Returns: Json;
      };
      mcp_create_knowledge_lesson: {
        Args: {
          p_catalog_id: string;
          p_description?: string;
          p_in_backlog?: boolean;
          p_position?: number;
          p_reels?: string[];
          p_study_day?: string;
          p_tag_names?: string[];
          p_title: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_create_knowledge_reel: {
        Args: { p_body: string; p_token: string; p_topic_id: string };
        Returns: Json;
      };
      mcp_create_knowledge_tag: {
        Args: { p_name: string; p_token: string };
        Returns: Json;
      };
      mcp_create_knowledge_topic: {
        Args: {
          p_catalog_id: string;
          p_description?: string;
          p_in_backlog?: boolean;
          p_study_day?: string;
          p_tag_ids?: string[];
          p_title: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_create_priority: {
        Args: { p_name: string; p_token: string; p_value: number };
        Returns: Json;
      };
      mcp_create_task: {
        Args: {
          p_at?: string;
          p_category: string;
          p_day?: string;
          p_description?: string;
          p_priority: string;
          p_title: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_delete_category: {
        Args: { p_id: string; p_token: string };
        Returns: boolean;
      };
      mcp_delete_knowledge_catalog: {
        Args: { p_id: string; p_token: string };
        Returns: Json;
      };
      mcp_delete_knowledge_category: {
        Args: { p_id: string; p_token: string };
        Returns: boolean;
      };
      mcp_delete_knowledge_reel: {
        Args: { p_id: string; p_token: string };
        Returns: Json;
      };
      mcp_delete_knowledge_tag: {
        Args: { p_id: string; p_token: string };
        Returns: boolean;
      };
      mcp_delete_knowledge_topic: {
        Args: { p_id: string; p_token: string };
        Returns: Json;
      };
      mcp_delete_task: {
        Args: { p_id: string; p_token: string };
        Returns: boolean;
      };
      mcp_delete_task_attachment: {
        Args: { p_id: string; p_token: string };
        Returns: string;
      };
      mcp_finish_upload: {
        Args: {
          p_id: string;
          p_mime: string;
          p_name: string;
          p_size: number;
          p_ticket: string;
        };
        Returns: Json;
      };
      mcp_get_expense: {
        Args: { p_id: string; p_token: string };
        Returns: Json;
      };
      mcp_get_knowledge_topic: {
        Args: { p_id: string; p_token: string };
        Returns: Json;
      };
      mcp_get_task: { Args: { p_id: string; p_token: string }; Returns: Json };
      mcp_header_user: { Args: Record<PropertyKey, never>; Returns: string };
      mcp_knowledge_catalog_json: {
        Args: { p_id: string; p_user: string };
        Returns: Json;
      };
      mcp_knowledge_reel_json: {
        Args: { p_id: string; p_user: string };
        Returns: Json;
      };
      mcp_knowledge_topic_json: {
        Args: { p_id: string; p_user: string };
        Returns: Json;
      };
      mcp_list_categories: { Args: { p_token: string }; Returns: Json };
      mcp_list_expenses: {
        Args: {
          p_category_id?: string;
          p_from?: string;
          p_limit?: number;
          p_offset?: number;
          p_to?: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_list_knowledge_catalogs: {
        Args: { p_category_id?: string; p_token: string };
        Returns: Json;
      };
      mcp_list_knowledge_categories: {
        Args: { p_token: string };
        Returns: Json;
      };
      mcp_list_knowledge_tags: { Args: { p_token: string }; Returns: Json };
      mcp_list_knowledge_topics: {
        Args: {
          p_catalog_id?: string;
          p_from?: string;
          p_limit?: number;
          p_offset?: number;
          p_q?: string;
          p_scope?: string;
          p_tag_id?: string;
          p_to?: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_list_priorities: { Args: { p_token: string }; Returns: Json };
      mcp_list_statuses: { Args: { p_token: string }; Returns: Json };
      mcp_list_task_attachments: {
        Args: { p_task_id: string; p_token: string };
        Returns: Json;
      };
      mcp_list_task_comments: {
        Args: { p_task_id: string; p_token: string };
        Returns: Json;
      };
      mcp_list_task_history: {
        Args: { p_task_id: string; p_token: string };
        Returns: Json;
      };
      mcp_list_tasks: {
        Args: {
          p_backlog?: boolean;
          p_category?: string;
          p_from?: string;
          p_limit?: number;
          p_offset?: number;
          p_status?: string;
          p_to?: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_notify_change: {
        Args: { p_domain: string; p_token: string };
        Returns: boolean;
      };
      mcp_request_upload: {
        Args: {
          p_mime: string;
          p_name: string;
          p_task_id: string;
          p_token: string;
        };
        Returns: Json;
      };
      mcp_resolve_category: {
        Args: { p_ref: string; p_user: string };
        Returns: string;
      };
      mcp_resolve_priority: {
        Args: { p_ref: string; p_user: string };
        Returns: string;
      };
      mcp_resolve_status: {
        Args: { p_ref: string; p_user: string };
        Returns: string;
      };
      mcp_set_knowledge_progress: {
        Args: { p_done: boolean; p_reel_id: string; p_token: string };
        Returns: Json;
      };
      mcp_set_task_status: {
        Args: { p_id: string; p_status: string; p_token: string };
        Returns: Json;
      };
      mcp_sync_knowledge_topic_tags: {
        Args: { p_tags: string[]; p_topic: string; p_user: string };
        Returns: undefined;
      };
      mcp_task_json: { Args: { p_id: string; p_user: string }; Returns: Json };
      mcp_ticket_hash: { Args: { p_ticket: string }; Returns: string };
      mcp_ticket_user: { Args: Record<PropertyKey, never>; Returns: string };
      mcp_token_user: { Args: { p_token: string }; Returns: string };
      mcp_update_category: {
        Args: { p_id: string; p_patch: Json; p_token: string };
        Returns: Json;
      };
      mcp_update_knowledge_catalog: {
        Args: { p_id: string; p_patch: Json; p_token: string };
        Returns: Json;
      };
      mcp_update_knowledge_category: {
        Args: { p_id: string; p_patch: Json; p_token: string };
        Returns: Json;
      };
      mcp_update_knowledge_reel: {
        Args: { p_id: string; p_patch: Json; p_token: string };
        Returns: Json;
      };
      mcp_update_knowledge_tag: {
        Args: { p_id: string; p_name: string; p_token: string };
        Returns: Json;
      };
      mcp_update_knowledge_topic: {
        Args: { p_id: string; p_patch: Json; p_token: string };
        Returns: Json;
      };
      mcp_update_task: {
        Args: { p_id: string; p_patch: Json; p_token: string };
        Returns: Json;
      };
      mcp_user: { Args: { p_token: string }; Returns: string };
      next_task_key: { Args: { p_user: string }; Returns: string };
      record_field_use: {
        Args: { p_field: string; p_value: string };
        Returns: undefined;
      };
      record_task_history: {
        Args: {
          p_field?: string;
          p_kind: string;
          p_new?: string;
          p_old?: string;
          p_task: string;
          p_user: string;
        };
        Returns: undefined;
      };
      seed_time_defaults: { Args: { target: string }; Returns: undefined };
      task_step_name: {
        Args: { p_progress: boolean; p_status: string; p_user: string };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
