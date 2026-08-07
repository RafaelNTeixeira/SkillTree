/**
 * Hand-written types mirroring `sql/001_initial_schema.sql`.
 * In a real project, prefer generating this automatically with:
 *   supabase gen types typescript --project-id <id> > lib/supabase/database.types.ts
 * Kept minimal here so the rest of the app has something concrete to import.
 *
 * IMPORTANT: current @supabase/supabase-js + @supabase/ssr typings run your
 * `select(...)` strings through a compile-time SQL-ish parser that requires
 * the schema to fully satisfy `GenericSchema` (Tables + Views + Functions,
 * and every table/view needs a `Relationships` array) — leaving any of that
 * out doesn't just lose type safety, it makes query results resolve to
 * `never` instead of gracefully falling back to `any`. Everything below is
 * filled in (even where empty) specifically to avoid that trap.
 */

export type StatType = 'STR' | 'AGI' | 'INT' | 'WIS' | 'CHA' | 'END';
export type NodeStatus = 'Locked' | 'Available' | 'Completed';

export interface Database {
  // Required by current @supabase/supabase-js / @supabase/ssr typings so this
  // hand-written Database type satisfies their internal schema constraints.
  // If you regenerate this file with `supabase gen types typescript`, it
  // will include this automatically.
  __InternalSupabase: {
    PostgrestVersion: '12';
  };
  public: {
    Tables: {
      skill_trees: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          theme: string;
          template_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          theme?: string;
          template_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['skill_trees']['Insert']>;
        Relationships: [];
      };
      nodes: {
        Row: {
          id: string;
          tree_id: string;
          title: string;
          description: string | null;
          xp_reward: number;
          stat_category: StatType;
          target_metric: string | null;
          is_boss_node: boolean;
          position_x: number;
          position_y: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tree_id: string;
          title: string;
          description?: string | null;
          xp_reward?: number;
          stat_category: StatType;
          target_metric?: string | null;
          is_boss_node?: boolean;
          position_x?: number;
          position_y?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['nodes']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'nodes_tree_id_fkey';
            columns: ['tree_id'];
            isOneToOne: false;
            referencedRelation: 'skill_trees';
            referencedColumns: ['id'];
          }
        ];
      };
      edges: {
        Row: {
          id: string;
          source_node_id: string;
          target_node_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          source_node_id: string;
          target_node_id: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['edges']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'edges_source_node_id_fkey';
            columns: ['source_node_id'];
            isOneToOne: false;
            referencedRelation: 'nodes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'edges_target_node_id_fkey';
            columns: ['target_node_id'];
            isOneToOne: false;
            referencedRelation: 'nodes';
            referencedColumns: ['id'];
          }
        ];
      };
      user_progress: {
        Row: {
          user_id: string;
          node_id: string;
          current_metric: number;
          status: NodeStatus;
          completed_at: string | null;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          node_id: string;
          current_metric?: number;
          status?: NodeStatus;
          completed_at?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['user_progress']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'user_progress_node_id_fkey';
            columns: ['node_id'];
            isOneToOne: false;
            referencedRelation: 'nodes';
            referencedColumns: ['id'];
          }
        ];
      };
      user_stats: {
        Row: {
          user_id: string;
          total_str: number;
          total_agi: number;
          total_int: number;
          total_wis: number;
          total_cha: number;
          total_end: number;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          total_str?: number;
          total_agi?: number;
          total_int?: number;
          total_wis?: number;
          total_cha?: number;
          total_end?: number;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['user_stats']['Insert']>;
        Relationships: [];
      };
    };
    Views: {
      // Mirrors the `nodes_with_progress` view from sql/001_initial_schema.sql.
      nodes_with_progress: {
        Row: {
          id: string;
          tree_id: string;
          title: string;
          description: string | null;
          xp_reward: number;
          stat_category: StatType;
          target_metric: string | null;
          is_boss_node: boolean;
          position_x: number;
          position_y: number;
          created_at: string;
          progress_user_id: string | null;
          status: NodeStatus | null;
          current_metric: number | null;
          completed_at: string | null;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
  };
}
