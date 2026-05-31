export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type LangCode = 'th' | 'en' | 'ko'
export type GenderType = 'male' | 'female' | 'other' | 'prefer_not'
export type GroupStatus = 'recruiting' | 'ongoing' | 'ended'
export type JoinType = 'free' | 'approval'
export type GroupType = 'one_time' | 'regular'
export type MeetingType = 'offline' | 'online'
export type MemberStatus = 'pending' | 'approved' | 'rejected' | 'left' | 'banned'
export type MemberRole = 'host' | 'member'
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type HostAppStatus = 'pending' | 'approved' | 'rejected'
export type ReportTarget = 'user' | 'group' | 'photo_post' | 'photo_comment' | 'chat_message' | 'dm_message' | 'host'
export type ReportReason = 'abuse' | 'sexual_harassment' | 'fraud' | 'spam' | 'inappropriate_photo' | 'privacy_leak' | 'violence' | 'hate_speech' | 'illegal' | 'other'
export type ReportStatus = 'received' | 'reviewing' | 'resolved' | 'dismissed'
export type TermsType = 'terms_of_service' | 'privacy_policy' | 'community_guidelines'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          nickname: string
          avatar_url: string | null
          bio: string | null
          region_id: number | null
          preferred_lang: LangCode
          gender: GenderType | null
          birth_year: number | null
          is_host: boolean
          is_suspended: boolean
          suspended_until: string | null
          report_count: number
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at' | 'report_count' | 'is_host' | 'is_suspended'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      regions: {
        Row: {
          id: number
          name_th: string
          name_en: string
          name_ko: string
          is_active: boolean
          sort_order: number
        }
        Insert: Omit<Database['public']['Tables']['regions']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['regions']['Insert']>
      }
      group_categories: {
        Row: {
          id: number
          slug: string
          name_th: string
          name_en: string
          name_ko: string
          icon_name: string | null
          is_active: boolean
          sort_order: number
        }
        Insert: Omit<Database['public']['Tables']['group_categories']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['group_categories']['Insert']>
      }
      groups: {
        Row: {
          id: string
          title: string
          description: string
          category_id: number
          region_id: number
          host_id: string
          cover_image_url: string | null
          max_members: number
          member_count: number
          status: GroupStatus
          join_type: JoinType
          group_type: GroupType
          meeting_type: MeetingType
          is_paid: boolean
          fee_amount: number | null
          fee_currency: string | null
          scheduled_at: string | null
          location_name: string | null
          location_address: string | null
          is_public: boolean
          is_hidden: boolean
          view_count: number
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['groups']['Row'], 'id' | 'created_at' | 'updated_at' | 'member_count' | 'view_count' | 'is_hidden'>
        Update: Partial<Database['public']['Tables']['groups']['Insert']>
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: MemberRole
          status: MemberStatus
          joined_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['group_members']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['group_members']['Insert']>
      }
      group_join_requests: {
        Row: {
          id: string
          group_id: string
          user_id: string
          message: string | null
          status: RequestStatus
          processed_by: string | null
          processed_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['group_join_requests']['Row'], 'id' | 'created_at' | 'status'>
        Update: Partial<Database['public']['Tables']['group_join_requests']['Insert']>
      }
      group_photo_posts: {
        Row: {
          id: string
          group_id: string
          author_id: string
          content: string | null
          like_count: number
          comment_count: number
          is_hidden: boolean
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['group_photo_posts']['Row'], 'id' | 'created_at' | 'updated_at' | 'like_count' | 'comment_count' | 'is_hidden'>
        Update: Partial<Database['public']['Tables']['group_photo_posts']['Insert']>
      }
      group_photo_post_images: {
        Row: {
          id: string
          post_id: string
          storage_path: string
          sort_order: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['group_photo_post_images']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['group_photo_post_images']['Insert']>
      }
      group_photo_comments: {
        Row: {
          id: string
          post_id: string
          group_id: string
          author_id: string
          content: string
          is_hidden: boolean
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['group_photo_comments']['Row'], 'id' | 'created_at' | 'updated_at' | 'is_hidden'>
        Update: Partial<Database['public']['Tables']['group_photo_comments']['Insert']>
      }
      group_photo_likes: {
        Row: {
          id: string
          post_id: string
          user_id: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['group_photo_likes']['Row'], 'id' | 'created_at'>
        Update: never
      }
      group_chat_rooms: {
        Row: {
          id: string
          group_id: string
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['group_chat_rooms']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['group_chat_rooms']['Insert']>
      }
      group_chat_messages: {
        Row: {
          id: string
          room_id: string
          group_id: string
          sender_id: string
          content: string
          message_type: 'text' | 'image' | 'system'
          is_hidden: boolean
          created_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['group_chat_messages']['Row'], 'id' | 'created_at' | 'is_hidden'>
        Update: Partial<Database['public']['Tables']['group_chat_messages']['Insert']>
      }
      dm_threads: {
        Row: {
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['dm_threads']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['dm_threads']['Insert']>
      }
      dm_participants: {
        Row: {
          id: string
          thread_id: string
          user_id: string
          is_hidden: boolean
          joined_at: string
        }
        Insert: Omit<Database['public']['Tables']['dm_participants']['Row'], 'id' | 'joined_at'>
        Update: Partial<Database['public']['Tables']['dm_participants']['Insert']>
      }
      message_requests: {
        Row: {
          id: string
          thread_id: string
          requester_id: string
          target_id: string
          status: RequestStatus
          processed_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['message_requests']['Row'], 'id' | 'created_at' | 'status'>
        Update: Partial<Database['public']['Tables']['message_requests']['Insert']>
      }
      dm_messages: {
        Row: {
          id: string
          thread_id: string
          sender_id: string
          content: string
          message_type: 'text' | 'image'
          is_read: boolean
          created_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['dm_messages']['Row'], 'id' | 'created_at' | 'is_read'>
        Update: Partial<Database['public']['Tables']['dm_messages']['Insert']>
      }
      reports: {
        Row: {
          id: string
          reporter_id: string
          target_type: ReportTarget
          target_id: string
          reason: ReportReason
          description: string | null
          status: ReportStatus
          processed_by: string | null
          processed_at: string | null
          admin_note: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['reports']['Row'], 'id' | 'created_at' | 'status'>
        Update: Partial<Database['public']['Tables']['reports']['Insert']>
      }
      blocks: {
        Row: {
          id: string
          blocker_id: string
          blocked_id: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['blocks']['Row'], 'id' | 'created_at'>
        Update: never
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          target_type: string | null
          target_id: string | null
          title_th: string | null
          title_en: string | null
          title_ko: string | null
          body_th: string | null
          body_en: string | null
          body_ko: string | null
          is_read: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at' | 'is_read'>
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
      favorites: {
        Row: {
          id: string
          user_id: string
          group_id: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['favorites']['Row'], 'id' | 'created_at'>
        Update: never
      }
      announcements: {
        Row: {
          id: string
          title_th: string
          title_en: string | null
          title_ko: string | null
          content_th: string
          content_en: string | null
          content_ko: string | null
          is_published: boolean
          published_at: string | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['announcements']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['announcements']['Insert']>
      }
      host_applications: {
        Row: {
          id: string
          user_id: string
          introduction: string
          motivation: string
          sns_url: string | null
          status: HostAppStatus
          reviewed_by: string | null
          reviewed_at: string | null
          reject_reason: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['host_applications']['Row'], 'id' | 'created_at' | 'status'>
        Update: Partial<Database['public']['Tables']['host_applications']['Insert']>
      }
      app_settings: {
        Row: {
          id: number
          key: string
          value: string
          description: string | null
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['app_settings']['Row'], 'id' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['app_settings']['Insert']>
      }
      terms_versions: {
        Row: {
          id: string
          type: TermsType
          version: string
          content_th: string
          content_en: string | null
          content_ko: string | null
          is_active: boolean
          published_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['terms_versions']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['terms_versions']['Insert']>
      }
    }
    Functions: {
      is_approved_member: { Args: { p_group_id: string }; Returns: boolean }
      is_group_host: { Args: { p_group_id: string }; Returns: boolean }
      is_admin: { Args: Record<string, never>; Returns: boolean }
      is_dm_participant: { Args: { p_thread_id: string }; Returns: boolean }
      has_shared_group: { Args: { p_target_id: string }; Returns: boolean }
    }
  }
}
