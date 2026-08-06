/**
 * Hand-written types mirroring `sql/001_initial_schema.sql`.
 * In a real project, prefer generating this automatically with:
 *   supabase gen types typescript --project-id <id> > lib/supabase/database.types.ts
 * Kept minimal here so the rest of the app has something concrete to import.
 */

export type StatType = 'STR' | 'AGI' | 'INT' | 'WIS' | 'CHA' | 'END';
export type NodeStatus = 'Locked' | 'Available' | 'Completed';

export interface Database {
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
      };
    };
  };
}
