export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  keystone: {
    Tables: {
      areas: {
        Row: {
          slug: string;
          position: number;
          title: string;
          title_ar: string;
          line: string;
          line_ar: string;
          prices: Json;
          asked: Json;
          bring: Json;
          bring_ar: Json;
        };
        Insert: {
          slug: string;
          position: number;
          title: string;
          title_ar: string;
          line: string;
          line_ar: string;
          prices: Json;
          asked: Json;
          bring: Json;
          bring_ar: Json;
        };
        Update: {
          slug?: string;
          position?: number;
          title?: string;
          title_ar?: string;
          line?: string;
          line_ar?: string;
          prices?: Json;
          asked?: Json;
          bring?: Json;
          bring_ar?: Json;
        };
        Relationships: [];
      };
      hours: {
        Row: {
          at: string;
        };
        Insert: {
          at: string;
        };
        Update: {
          at?: string;
        };
        Relationships: [];
      };
      lawyers: {
        Row: {
          slug: string;
          position: number;
          name: string;
          name_ar: string;
          areas: string[];
          text: string;
          text_ar: string;
        };
        Insert: {
          slug: string;
          position: number;
          name: string;
          name_ar: string;
          areas: string[];
          text: string;
          text_ar: string;
        };
        Update: {
          slug?: string;
          position?: number;
          name?: string;
          name_ar?: string;
          areas?: string[];
          text?: string;
          text_ar?: string;
        };
        Relationships: [];
      };
      matters: {
        Row: {
          id: string;
          code: string;
          user_id: string;
          is_sample: boolean;
          area: string;
          name: string;
          status: 'new' | 'answered' | 'closed';
          asked_at: string;
        };
        Insert: {
          id?: string;
          code?: string;
          user_id: string;
          is_sample?: boolean;
          area: string;
          name: string;
          status?: 'new' | 'answered' | 'closed';
          asked_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          user_id?: string;
          is_sample?: boolean;
          area?: string;
          name?: string;
          status?: 'new' | 'answered' | 'closed';
          asked_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'matters_area_fkey';
            columns: ['area'];
            isOneToOne: false;
            referencedRelation: 'areas';
            referencedColumns: ['slug'];
          },
        ];
      };
      meetings: {
        Row: {
          id: string;
          code: string;
          user_id: string;
          lawyer: string;
          area: string;
          day: string;
          at: string;
          name: string;
          note: string;
        };
        Insert: {
          id?: string;
          code?: string;
          user_id: string;
          lawyer: string;
          area: string;
          day: string;
          at: string;
          name: string;
          note?: string;
        };
        Update: {
          id?: string;
          code?: string;
          user_id?: string;
          lawyer?: string;
          area?: string;
          day?: string;
          at?: string;
          name?: string;
          note?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meetings_area_fkey';
            columns: ['area'];
            isOneToOne: false;
            referencedRelation: 'areas';
            referencedColumns: ['slug'];
          },
          {
            foreignKeyName: 'meetings_at_fkey';
            columns: ['at'];
            isOneToOne: false;
            referencedRelation: 'hours';
            referencedColumns: ['at'];
          },
          {
            foreignKeyName: 'meetings_lawyer_fkey';
            columns: ['lawyer'];
            isOneToOne: false;
            referencedRelation: 'lawyers';
            referencedColumns: ['slug'];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          matter_id: string;
          is_firm: boolean;
          author: string;
          body: string;
          sent_at: string;
        };
        Insert: {
          id?: string;
          matter_id: string;
          is_firm: boolean;
          author: string;
          body: string;
          sent_at?: string;
        };
        Update: {
          id?: string;
          matter_id?: string;
          is_firm?: boolean;
          author?: string;
          body?: string;
          sent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_matter_id_fkey';
            columns: ['matter_id'];
            isOneToOne: false;
            referencedRelation: 'matters';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      ask: {
        Args: { area: string; name: string; question: string };
        Returns: string;
      };
      book: {
        Args: { who: string; area: string; day: string; at: string; name: string; note: string };
        Returns: string;
      };
      diary: {
        Args: { who: string; days?: number };
        Returns: {
          day: string;
          at: string;
          is_free: boolean;
        }[];
      };
      fill_demo: {
        Args: { language: string };
        Returns: undefined;
      };
      reply: {
        Args: { matter: string; as_firm: boolean; author: string; body: string };
        Returns: undefined;
      };
      set_status: {
        Args: { matter: string; status: string };
        Returns: boolean;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
