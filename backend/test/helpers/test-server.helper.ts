import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import bcrypt from 'bcryptjs';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';

export interface MockUser {
  user_id: string;
  username: string;
  user_fullname: string;
  user_email: string;
  user_phone: string;
  user_gender: 'M' | 'F';
  user_dob: string;
  user_password: string;
  user_country: string;
  user_role: 'USER' | 'ADMIN';
  is_verified: boolean;
  user_created_at: string;
}

export interface MockVerification {
  verification_id: number;
  user_id: string;
  email: string;
  code: string;
  expires_at: Date;
  last_sent_at: Date;
  is_used: boolean;
}

export interface MockPublisher {
  publisher_id: string;
  publisher_name: string;
  publisher_email: string;
  publisher_website: string;
  publisher_province: string;
}

export interface MockCategory {
  category_id: string;
  category_name: string;
}

export interface MockGame {
  game_id: string;
  publisher_id: string;
  game_title: string;
  game_desc: string;
  game_price: number;
  release_date: string;
  sys: {
    req_os: string;
    req_processor: string;
    req_ram: string;
    req_gpu: string;
    req_storage: string;
  };
}

export interface MockPromoBanner {
  promo_id: string;
  game_id: string | null;
  promo_title: string;
  discount_percent: number;
  display_order: number;
  is_active: boolean;
}

export interface MockReview {
  review_id: string;
  game_id: string;
  user_id: string;
  review_star: number;
  review_content: string;
  review_created_at: string;
}

export interface MockPaymentMethod {
  method_id: string;
  method_name: string;
  is_active: boolean;
}

export interface MockOrder {
  order_id: string;
  user_id: string;
  game_id: string;
  total_amount: number;
  order_status: 'Pending' | 'Completed' | 'Cancelled';
  ordered_at: string;
}

export interface MockPayment {
  payment_id: string;
  order_id: string;
  method_id: string;
  payment_status: 'Pending' | 'Success' | 'Failed';
}

export interface MockGameImage {
  image_id: string;
  game_id: string;
  image_path: string;
  display_order: number;
  is_thumbnail: boolean;
}

export interface MockSession {
  session_id: string;
  user_id: string;
  is_verified: boolean;
  expires_at: Date;
}

export interface MockLibraryEntry {
  library_id: string;
  user_id: string;
  game_id: string;
  library_added_at: string;
}

export interface HttpResponse {
  status: number;
  json: Record<string, unknown>;
}

export class InMemoryDatabaseMock {
  public readonly users: MockUser[] = [];
  public readonly verifications: MockVerification[] = [];
  public readonly sessions: MockSession[] = [];
  public readonly publishers: MockPublisher[] = [];
  public readonly categories: MockCategory[] = [];
  public readonly gameCategories: Array<{ game_id: string; category_id: string }> = [];
  public readonly games: MockGame[] = [];
  public readonly gameImages: MockGameImage[] = [];
  public readonly promoBanners: MockPromoBanner[] = [];
  public readonly reviews: MockReview[] = [];
  public readonly wishlists: Array<{
    wishlist_id: string;
    user_id: string;
    game_id: string;
    wishlist_added_at: string;
  }> = [];
  public readonly paymentMethods: MockPaymentMethod[] = [];
  public readonly orders: MockOrder[] = [];
  public readonly payments: MockPayment[] = [];
  public readonly libraries: MockLibraryEntry[] = [];
  public isDatabaseHealthy = true;

  private verificationSeq = 1;

  public constructor() {
    this.seed();
  }

  public seed(): void {
    const userHash = bcrypt.hashSync('password123', 4);
    const adminHash = bcrypt.hashSync('admin123', 4);

    this.users.length = 0;
    this.verifications.length = 0;
    this.sessions.length = 0;
    this.publishers.length = 0;
    this.categories.length = 0;
    this.gameCategories.length = 0;
    this.games.length = 0;
    this.gameImages.length = 0;
    this.promoBanners.length = 0;
    this.reviews.length = 0;
    this.wishlists.length = 0;
    this.paymentMethods.length = 0;
    this.orders.length = 0;
    this.payments.length = 0;
    this.libraries.length = 0;
    this.isDatabaseHealthy = true;
    this.verificationSeq = 1;

    this.users.push(
      {
        user_id: 'usr_01',
        username: 'johndoe',
        user_fullname: 'John Doe',
        user_email: 'johndoe@sunib.ac.id',
        user_phone: '+62 812-3456-7890',
        user_country: 'Indonesia',
        user_gender: 'M',
        user_dob: '2002-05-14',
        user_password: userHash,
        user_role: 'USER',
        is_verified: true,
        user_created_at: '2026-10-01',
      },
      {
        user_id: 'usr_02',
        username: 'janesmith',
        user_fullname: 'Jane Smith',
        user_email: 'janesmith@sunib.ac.id',
        user_phone: '+62 813-9876-5432',
        user_country: 'Indonesia',
        user_gender: 'F',
        user_dob: '2001-08-22',
        user_password: userHash,
        user_role: 'USER',
        is_verified: true,
        user_created_at: '2026-10-10',
      },
      {
        user_id: 'usr_admin',
        username: 'admin',
        user_fullname: 'Sunib Admin Store',
        user_email: 'admin@sunib.ac.id',
        user_phone: '+62 811-0000-0001',
        user_country: 'Indonesia',
        user_gender: 'M',
        user_dob: '1998-01-15',
        user_password: adminHash,
        user_role: 'ADMIN',
        is_verified: true,
        user_created_at: '2026-09-01',
      },
    );

    this.publishers.push(
      {
        publisher_id: 'pub_01',
        publisher_name: 'Valve',
        publisher_province: 'USA',
        publisher_website: 'valve.com',
        publisher_email: 'contact@valve.com',
      },
      {
        publisher_id: 'pub_02',
        publisher_name: 'Ubisoft',
        publisher_province: 'France',
        publisher_website: 'ubisoft.com',
        publisher_email: 'contact@ubisoft.com',
      },
    );

    this.categories.push(
      { category_id: 'cat_01', category_name: 'Action' },
      { category_id: 'cat_02', category_name: 'RPG' },
      { category_id: 'cat_03', category_name: 'Singleplayer' },
    );

    this.games.push(
      {
        game_id: 'gm_01',
        publisher_id: 'pub_01',
        game_title: 'Dota 2',
        game_desc:
          'MOBA Game - Every day, millions of players worldwide enter battle as one of over a hundred Dota heroes in a 5v5 team clash.',
        game_price: 0,
        release_date: '2026-10-05',
        sys: {
          req_os: 'Win 10',
          req_processor: 'Intel i3',
          req_ram: '8 GB RAM',
          req_gpu: 'NVIDIA GTX 660',
          req_storage: '60 GB available space',
        },
      },
      {
        game_id: 'gm_03',
        publisher_id: 'pub_02',
        game_title: 'Assassins Creed',
        game_desc:
          'Action Adventure Game - Step into a richly detailed historical world crafted by Ubisoft with direct creator support and instant library delivery.',
        game_price: 500000,
        release_date: '2026-11-01',
        sys: {
          req_os: 'Win 10/11',
          req_processor: 'Intel i5',
          req_ram: '16 GB RAM',
          req_gpu: 'NVIDIA GTX 1060',
          req_storage: '100 GB available space',
        },
      },
    );

    this.gameCategories.push(
      { game_id: 'gm_01', category_id: 'cat_01' },
      { game_id: 'gm_03', category_id: 'cat_02' },
      { game_id: 'gm_03', category_id: 'cat_03' },
    );

    this.gameImages.push(
      {
        image_id: 'img_01',
        game_id: 'gm_01',
        image_path: '/assets/images/games/gm_01/slide-1.jpg',
        display_order: 1,
        is_thumbnail: true,
      },
      {
        image_id: 'img_02',
        game_id: 'gm_03',
        image_path: '/assets/images/games/gm_03/slide-1.jpg',
        display_order: 1,
        is_thumbnail: true,
      },
      {
        image_id: 'img_03',
        game_id: 'gm_03',
        image_path: '/assets/images/games/gm_03/slide-2.jpg',
        display_order: 2,
        is_thumbnail: false,
      },
    );

    this.promoBanners.push({
      promo_id: 'PRM001',
      game_id: 'gm_03',
      promo_title: 'Featured Promo',
      discount_percent: 0,
      display_order: 1,
      is_active: true,
    });

    this.reviews.push(
      {
        review_id: 'rev_01',
        game_id: 'gm_01',
        user_id: 'usr_01',
        review_star: 5,
        review_content: 'Game sangat seru!',
        review_created_at: '2026-11-20',
      },
      {
        review_id: 'rev_02',
        game_id: 'gm_03',
        user_id: 'usr_02',
        review_star: 4,
        review_content: 'Grafik mantap.',
        review_created_at: '2026-11-28',
      },
    );

    this.paymentMethods.push(
      { method_id: 'MTD001', method_name: 'QRIS', is_active: true },
      { method_id: 'MTD002', method_name: 'GoPay', is_active: true },
      { method_id: 'MTD003', method_name: 'BCA Virtual Account', is_active: true },
      { method_id: 'MTD004', method_name: 'Credit Card', is_active: true },
      { method_id: 'MTD005', method_name: 'Klaim Gratis', is_active: true },
    );

    this.libraries.push({
      library_id: 'LIB_ord_100',
      user_id: 'usr_01',
      game_id: 'gm_01',
      library_added_at: '2026-11-15',
    });

    this.orders.push({
      order_id: 'ord_100',
      user_id: 'usr_01',
      game_id: 'gm_01',
      total_amount: 0,
      order_status: 'Completed',
      ordered_at: '2026-11-15 09:30',
    });

    this.payments.push({
      payment_id: 'pay_100',
      order_id: 'ord_100',
      method_id: 'MTD002',
      payment_status: 'Success',
    });
  }

  private wrap<T extends QueryResultRow>(rows: T[]): QueryResult<T> {
    return {
      command: 'SELECT',
      rowCount: rows.length,
      oid: 0,
      fields: [],
      rows,
    };
  }

  private getCategoriesForGame(gameId: string): string[] {
    return this.gameCategories
      .filter((gc) => gc.game_id === gameId)
      .map((gc) => this.categories.find((c) => c.category_id === gc.category_id)?.category_name)
      .filter((name): name is string => Boolean(name))
      .sort((a, b) => a.localeCompare(b));
  }

  private getThumbnailForGame(gameId: string): string {
    const imgs = this.gameImages
      .filter((img) => img.game_id === gameId)
      .sort((a, b) => Number(b.is_thumbnail) - Number(a.is_thumbnail) || a.display_order - b.display_order);
    return imgs[0]?.image_path ?? '/assets/images/defaults/default-game-cover.jpg';
  }

  private getActiveDiscountForGame(gameId: string): number {
    const discounts = this.promoBanners
      .filter((pb) => pb.game_id === gameId && pb.is_active)
      .map((pb) => pb.discount_percent);
    return discounts.length > 0 ? Math.max(...discounts) : 0;
  }

  private computeAge(dob: string): number {
    const birth = new Date(dob);
    const now = new Date();
    let age = now.getUTCFullYear() - birth.getUTCFullYear();
    const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())) {
      age -= 1;
    }
    return age;
  }

  public async execute<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: readonly unknown[] = [],
  ): Promise<QueryResult<T>> {
    const sql = text.replace(/\s+/g, ' ').trim();

    if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
      return this.wrap([] as T[]);
    }

    if (sql === 'SELECT 1 AS ok') {
      if (!this.isDatabaseHealthy) {
        throw new Error('Database connection failed');
      }
      return this.wrap([{ ok: 1 } as unknown as T]);
    }

    // AUTH
    if (
      sql.includes('FROM user_table WHERE LOWER(username) = LOWER($1) OR LOWER(user_email) = LOWER($2)')
    ) {
      const [u, e] = params as [string, string];
      const hit = this.users.some(
        (x) =>
          x.username.toLowerCase() === u.toLowerCase() ||
          x.user_email.toLowerCase() === e.toLowerCase(),
      );
      return this.wrap((hit ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (
      sql.includes('FROM user_table WHERE LOWER(username) = LOWER($1) OR LOWER(user_email) = LOWER($1)')
    ) {
      const [id] = params as [string];
      const u = this.users.find(
        (x) =>
          x.username.toLowerCase() === id.toLowerCase() ||
          x.user_email.toLowerCase() === id.toLowerCase(),
      );
      return this.wrap(
        (u
          ? [
              {
                user_id: u.user_id,
                username: u.username,
                email: u.user_email,
                password_hash: u.user_password,
                role: u.user_role,
                is_verified: u.is_verified,
              },
            ]
          : []) as unknown as T[],
      );
    }

    if (sql.includes('user_password AS password_hash') && sql.includes('WHERE user_id = $1')) {
      const [id] = params as [string];
      const u = this.users.find((x) => x.user_id === id);
      return this.wrap(
        (u
          ? [
              {
                user_id: u.user_id,
                username: u.username,
                email: u.user_email,
                password_hash: u.user_password,
                role: u.user_role,
                is_verified: u.is_verified,
              },
            ]
          : []) as unknown as T[],
      );
    }

    if (sql.startsWith('INSERT INTO user_table (')) {
      const [
        user_id,
        username,
        user_fullname,
        user_email,
        user_phone,
        user_gender,
        user_dob,
        user_password,
        user_country,
        user_role,
      ] = params as [
        string,
        string,
        string,
        string,
        string,
        'M' | 'F',
        string,
        string,
        string,
        'USER' | 'ADMIN',
      ];
      const row: MockUser = {
        user_id,
        username,
        user_fullname,
        user_email,
        user_phone,
        user_gender,
        user_dob,
        user_password,
        user_country,
        user_role,
        is_verified: false,
        user_created_at: '2026-12-22',
      };
      this.users.push(row);
      return this.wrap([
        {
          user_id: row.user_id,
          username: row.username,
          email: row.user_email,
          password_hash: row.user_password,
          role: row.user_role,
          is_verified: row.is_verified,
        } as unknown as T,
      ]);
    }

    if (sql.startsWith('INSERT INTO email_verification')) {
      const [user_id, email, code, ttl] = params as [string, string, string, number];
      const now = new Date();
      this.verifications.push({
        verification_id: this.verificationSeq++,
        user_id,
        email,
        code,
        expires_at: new Date(now.getTime() + ttl * 1000),
        last_sent_at: now,
        is_used: false,
      });
      return this.wrap([] as T[]);
    }

    if (
      sql.startsWith(
        'SELECT verification_id, user_id, email, code, expires_at, last_sent_at, is_used FROM email_verification',
      )
    ) {
      const [email] = params as [string];
      const matches = this.verifications
        .filter((v) => v.email.toLowerCase() === email.toLowerCase())
        .sort((a, b) => b.last_sent_at.getTime() - a.last_sent_at.getTime());
      return this.wrap((matches[0] ? [matches[0]] : []) as unknown as T[]);
    }

    if (sql.startsWith('UPDATE email_verification SET is_used = TRUE WHERE user_id = $1')) {
      const [userId, email] = params as [string, string];
      for (const v of this.verifications) {
        if (v.user_id === userId && v.email.toLowerCase() === email.toLowerCase()) {
          v.is_used = true;
        }
      }
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('SELECT verification_id FROM email_verification WHERE user_id = $1')) {
      const [userId, email, code] = params as [string, string, string];
      const now = Date.now();
      const found = this.verifications.find(
        (v) =>
          v.user_id === userId &&
          v.email.toLowerCase() === email.toLowerCase() &&
          v.code === code &&
          !v.is_used &&
          v.expires_at.getTime() > now,
      );
      return this.wrap(
        (found ? [{ verification_id: found.verification_id }] : []) as unknown as T[],
      );
    }

    if (
      sql.startsWith('UPDATE email_verification SET is_used = TRUE WHERE verification_id = $1')
    ) {
      const [vid] = params as [number];
      const found = this.verifications.find((v) => v.verification_id === vid);
      if (found) found.is_used = true;
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('UPDATE user_table SET is_verified = TRUE')) {
      const [userId] = params as [string];
      const user = this.users.find((u) => u.user_id === userId);
      if (user) user.is_verified = true;
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('UPDATE user_table SET is_verified = FALSE')) {
      const [userId] = params as [string];
      const user = this.users.find((u) => u.user_id === userId);
      if (user) user.is_verified = false;
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('INSERT INTO user_session')) {
      const [session_id, user_id, is_verified, expiresAtIso] = params as [
        string,
        string,
        boolean,
        string,
      ];
      this.sessions.push({
        session_id,
        user_id,
        is_verified: Boolean(is_verified),
        expires_at: new Date(expiresAtIso),
      });
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('SELECT session_id, user_id, is_verified FROM user_session')) {
      const [sessionId] = params as [string];
      const now = Date.now();
      const found = this.sessions.find(
        (s) => s.session_id === sessionId && s.expires_at.getTime() > now,
      );
      return this.wrap((found ? [found] : []) as unknown as T[]);
    }

    if (sql.startsWith('UPDATE user_session SET is_verified = TRUE')) {
      const [sessionId] = params as [string];
      const found = this.sessions.find((s) => s.session_id === sessionId);
      if (found) found.is_verified = true;
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('DELETE FROM user_session')) {
      const [sessionId] = params as [string];
      const idx = this.sessions.findIndex((s) => s.session_id === sessionId);
      if (idx !== -1) this.sessions.splice(idx, 1);
      return this.wrap([] as T[]);
    }

    // GAMES
    if (
      sql.includes(
        'FROM game g JOIN publisher p ON p.publisher_id = g.publisher_id LEFT JOIN review r ON r.game_id = g.game_id',
      )
    ) {
      const userId = params[0] as string | null;
      let list = [...this.games];
      let nextParam = 1;

      if (sql.includes('g.game_title ILIKE')) {
        const searchLike = String(params[nextParam] ?? '');
        const needle = searchLike.replace(/%/g, '').toLowerCase();
        list = list.filter((g) => {
          const pub = this.publishers.find((p) => p.publisher_id === g.publisher_id);
          return (
            g.game_title.toLowerCase().includes(needle) ||
            g.game_desc.toLowerCase().includes(needle) ||
            (pub?.publisher_name.toLowerCase().includes(needle) ?? false)
          );
        });
        nextParam += 1;
      }

      if (sql.includes('LOWER(c_f.category_name) = LOWER')) {
        const category = String(params[nextParam] ?? '').toLowerCase();
        list = list.filter((g) =>
          this.getCategoriesForGame(g.game_id).some((c) => c.toLowerCase() === category),
        );
        nextParam += 1;
      }

      if (sql.includes('g.game_price = 0')) list = list.filter((g) => g.game_price === 0);
      if (sql.includes('g.game_price > 0')) list = list.filter((g) => g.game_price > 0);

      const rows = list.map((g) => {
        const pub = this.publishers.find((p) => p.publisher_id === g.publisher_id)!;
        const cats = this.getCategoriesForGame(g.game_id);
        const revs = this.reviews.filter((r) => r.game_id === g.game_id);
        const avg = revs.length > 0 ? revs.reduce((a, r) => a + r.review_star, 0) / revs.length : 0;
        return {
          game_id: g.game_id,
          title: g.game_title,
          short_description: g.game_desc.slice(0, 120),
          category: cats[0] ?? 'Uncategorized',
          tags: cats,
          release_date: g.release_date,
          price: g.game_price,
          discount_percent: this.getActiveDiscountForGame(g.game_id),
          average_rating: Number(avg.toFixed(1)),
          review_count: revs.length,
          thumbnail_url: this.getThumbnailForGame(g.game_id),
          publisher_id: pub.publisher_id,
          publisher_name: pub.publisher_name,
          publisher_country: pub.publisher_province,
          is_in_library: userId
            ? this.libraries.some((l) => l.user_id === userId && l.game_id === g.game_id)
            : false,
          is_wishlisted: userId
            ? this.wishlists.some((w) => w.user_id === userId && w.game_id === g.game_id)
            : false,
          _release_date: g.release_date,
        };
      });

      if (sql.includes('ORDER BY g.game_title ASC')) {
        rows.sort((a, b) => a.title.localeCompare(b.title));
      } else if (sql.includes('ORDER BY g.game_price ASC')) {
        rows.sort((a, b) => a.price - b.price || a.title.localeCompare(b.title));
      } else if (sql.includes('ORDER BY g.game_price DESC')) {
        rows.sort((a, b) => b.price - a.price || a.title.localeCompare(b.title));
      } else if (sql.includes('ORDER BY g.release_date DESC')) {
        rows.sort((a, b) => b._release_date.localeCompare(a._release_date));
      } else {
        rows.sort((a, b) => b.average_rating - a.average_rating || b.review_count - a.review_count);
      }

      return this.wrap(rows as unknown as T[]);
    }

    if (sql.includes('FROM promo_banner pb JOIN game g ON g.game_id = pb.game_id')) {
      const activePromo = [...this.promoBanners]
        .filter((pb) => pb.is_active && pb.game_id !== null)
        .sort((a, b) => a.display_order - b.display_order)[0];
      if (!activePromo || !activePromo.game_id) return this.wrap([] as T[]);
      const g = this.games.find((x) => x.game_id === activePromo.game_id);
      if (!g) return this.wrap([] as T[]);
      const pub = this.publishers.find((p) => p.publisher_id === g.publisher_id)!;
      const cats = this.getCategoriesForGame(g.game_id);
      return this.wrap([
        {
          game_id: g.game_id,
          title: g.game_title,
          category: cats[0] ?? 'Uncategorized',
          license_type: 'PC DIGITAL LICENSE',
          description: g.game_desc,
          price: g.game_price,
          discount_percent: activePromo.discount_percent,
          thumbnail_url: this.getThumbnailForGame(g.game_id),
          promo_image_url: '/assets/images/promos/banner-1.jpg',
          publisher_id: pub.publisher_id,
          publisher_name: pub.publisher_name,
          publisher_country: pub.publisher_province,
        } as unknown as T,
      ]);
    }

    if (
      sql.includes('FROM game g JOIN publisher p ON p.publisher_id = g.publisher_id ORDER BY g.release_date DESC LIMIT 1')
    ) {
      const latest = [...this.games].sort((a, b) => b.release_date.localeCompare(a.release_date))[0];
      if (!latest) return this.wrap([] as T[]);
      const pub = this.publishers.find((p) => p.publisher_id === latest.publisher_id)!;
      const cats = this.getCategoriesForGame(latest.game_id);
      return this.wrap([
        {
          game_id: latest.game_id,
          title: latest.game_title,
          category: cats[0] ?? 'Uncategorized',
          license_type: 'PC DIGITAL LICENSE',
          description: latest.game_desc,
          price: latest.game_price,
          discount_percent: this.getActiveDiscountForGame(latest.game_id),
          thumbnail_url: this.getThumbnailForGame(latest.game_id),
          promo_image_url: '/assets/images/defaults/default-promo-banner.jpg',
          publisher_id: pub.publisher_id,
          publisher_name: pub.publisher_name,
          publisher_country: pub.publisher_province,
        } as unknown as T,
      ]);
    }

    if (
      sql.includes(
        'LEFT JOIN system_requirement sr ON sr.game_id = g.game_id LEFT JOIN review r ON r.game_id = g.game_id WHERE g.game_id = $1',
      )
    ) {
      const [gameId, userId] = params as [string, string | null];
      const g = this.games.find((x) => x.game_id === gameId);
      if (!g) return this.wrap([] as T[]);
      const pub = this.publishers.find((p) => p.publisher_id === g.publisher_id)!;
      const cats = this.getCategoriesForGame(g.game_id);
      const revs = this.reviews.filter((r) => r.game_id === g.game_id);
      const avg = revs.length > 0 ? revs.reduce((a, r) => a + r.review_star, 0) / revs.length : 0;
      return this.wrap([
        {
          game_id: g.game_id,
          title: g.game_title,
          category: cats[0] ?? 'Uncategorized',
          tags: cats,
          release_date: g.release_date,
          license_type: 'PC DIGITAL LICENSE',
          description: g.game_desc,
          price: g.game_price,
          discount_percent: this.getActiveDiscountForGame(g.game_id),
          average_rating: Number(avg.toFixed(1)),
          review_count: revs.length,
          thumbnail_url: this.getThumbnailForGame(g.game_id),
          is_wishlisted: userId
            ? this.wishlists.some((w) => w.user_id === userId && w.game_id === g.game_id)
            : false,
          is_in_library: userId
            ? this.libraries.some((l) => l.user_id === userId && l.game_id === g.game_id)
            : false,
          publisher_id: pub.publisher_id,
          publisher_name: pub.publisher_name,
          publisher_country: pub.publisher_province,
          os: g.sys.req_os,
          processor: g.sys.req_processor,
          ram: g.sys.req_ram,
          gpu: g.sys.req_gpu,
          storage: g.sys.req_storage,
        } as unknown as T,
      ]);
    }

    if (sql.includes('FROM game_image WHERE game_id = $1')) {
      const [gameId] = params as [string];
      const imgs = this.gameImages
        .filter((img) => img.game_id === gameId)
        .sort((a, b) => Number(b.is_thumbnail) - Number(a.is_thumbnail) || a.display_order - b.display_order)
        .map((img) => ({
          image_id: img.image_id,
          game_id: img.game_id,
          image_path: img.image_path,
          display_order: img.display_order,
          is_thumbnail: img.is_thumbnail,
        }));
      return this.wrap(imgs as unknown as T[]);
    }

    if (sql.includes('FROM game_image ORDER BY game_id ASC')) {
      const imgs = [...this.gameImages]
        .sort(
          (a, b) =>
            a.game_id.localeCompare(b.game_id) ||
            Number(b.is_thumbnail) - Number(a.is_thumbnail) ||
            a.display_order - b.display_order,
        )
        .map((img) => ({
          image_id: img.image_id,
          game_id: img.game_id,
          image_path: img.image_path,
          display_order: img.display_order,
          is_thumbnail: img.is_thumbnail,
        }));
      return this.wrap(imgs as unknown as T[]);
    }

    if (
      sql.includes('FROM publisher WHERE publisher_id = $1 LIMIT 1') &&
      sql.includes('AS logo_url') &&
      !sql.includes('publisher_website')
    ) {
      const [pubId] = params as [string];
      const p = this.publishers.find((x) => x.publisher_id === pubId);
      return this.wrap(
        (p
          ? [
              {
                publisher_id: p.publisher_id,
                logo_url: `/assets/images/publishers/logos/${p.publisher_id}.png`,
                banner_url: `/assets/images/publishers/banners/${p.publisher_id}-banner.jpg`,
              },
            ]
          : []) as unknown as T[],
      );
    }

    if (sql.includes('FROM promo_banner WHERE is_active = TRUE')) {
      const promos = [...this.promoBanners]
        .filter((pb) => pb.is_active)
        .sort((a, b) => a.display_order - b.display_order)
        .map((pb) => ({
          promo_id: pb.promo_id,
          game_id: pb.game_id,
          promo_title: pb.promo_title,
          promo_image_url: '/assets/images/promos/banner-1.jpg',
          discount_percent: pb.discount_percent,
          display_order: pb.display_order,
        }));
      return this.wrap(promos as unknown as T[]);
    }

    if (sql === 'SELECT 1 FROM game WHERE game_id = $1 LIMIT 1') {
      const [gameId] = params as [string];
      const exists = this.games.some((g) => g.game_id === gameId);
      return this.wrap((exists ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    // PUBLISHERS
    if (sql.includes('COUNT(g.game_id)::int AS published_titles_count FROM publisher p')) {
      const rows = [...this.publishers]
        .sort((a, b) => a.publisher_name.localeCompare(b.publisher_name))
        .map((p) => ({
          publisher_id: p.publisher_id,
          name: p.publisher_name,
          country: p.publisher_province,
          logo_url: `/assets/images/publishers/logos/${p.publisher_id}.png`,
          banner_url: `/assets/images/publishers/banners/${p.publisher_id}-banner.jpg`,
          published_titles_count: this.games.filter((g) => g.publisher_id === p.publisher_id).length,
        }));
      return this.wrap(rows as unknown as T[]);
    }

    if (sql.includes('FROM publisher WHERE publisher_id = $1 LIMIT 1') && sql.includes('publisher_website')) {
      const [pubId] = params as [string];
      const p = this.publishers.find((x) => x.publisher_id === pubId);
      return this.wrap(
        (p
          ? [
              {
                publisher_id: p.publisher_id,
                name: p.publisher_name,
                country: p.publisher_province,
                website: p.publisher_website,
                contact_email: p.publisher_email,
                logo_url: `/assets/images/publishers/logos/${p.publisher_id}.png`,
                banner_url: `/assets/images/publishers/banners/${p.publisher_id}-banner.jpg`,
                is_sdg8_partner: true,
              },
            ]
          : []) as unknown as T[],
      );
    }

    if (
      sql.includes(
        'FROM game g LEFT JOIN review r ON r.game_id = g.game_id WHERE g.publisher_id = $1',
      )
    ) {
      const [pubId, userId] = params as [string, string | null];
      const rows = this.games
        .filter((g) => g.publisher_id === pubId)
        .map((g) => {
          const cats = this.getCategoriesForGame(g.game_id);
          const revs = this.reviews.filter((r) => r.game_id === g.game_id);
          const avg = revs.length > 0 ? revs.reduce((a, r) => a + r.review_star, 0) / revs.length : 0;
          return {
            game_id: g.game_id,
            title: g.game_title,
            short_description: g.game_desc.slice(0, 120),
            category: cats[0] ?? 'Uncategorized',
            price: g.game_price,
            discount_percent: this.getActiveDiscountForGame(g.game_id),
            average_rating: Number(avg.toFixed(1)),
            review_count: revs.length,
            thumbnail_url: this.getThumbnailForGame(g.game_id),
            is_in_library: userId
              ? this.libraries.some((l) => l.user_id === userId && l.game_id === g.game_id)
              : false,
          };
        });
      return this.wrap(rows as unknown as T[]);
    }

    // REVIEWS
    if (sql.includes('FROM review r JOIN user_table u ON u.user_id = r.user_id WHERE r.game_id = $1')) {
      const [gameId] = params as [string];
      const rows = this.reviews
        .filter((r) => r.game_id === gameId)
        .map((r) => ({
          review_id: r.review_id,
          game_id: r.game_id,
          user_id: r.user_id,
          username: this.users.find((u) => u.user_id === r.user_id)?.username ?? 'unknown',
          rating: r.review_star,
          comment: r.review_content,
          created_at: r.review_created_at,
        }));
      return this.wrap(rows as unknown as T[]);
    }

    if (sql === 'SELECT 1 FROM review WHERE game_id = $1 AND user_id = $2 LIMIT 1') {
      const [gameId, userId] = params as [string, string];
      const hit = this.reviews.some((r) => r.game_id === gameId && r.user_id === userId);
      return this.wrap((hit ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (sql.includes('INSERT INTO review (review_id, game_id, user_id, review_star, review_content)')) {
      const [review_id, game_id, user_id, review_star, review_content] = params as [
        string,
        string,
        string,
        number,
        string,
      ];
      const rev: MockReview = {
        review_id,
        game_id,
        user_id,
        review_star,
        review_content,
        review_created_at: '2026-12-22',
      };
      this.reviews.push(rev);
      const username = this.users.find((u) => u.user_id === user_id)?.username ?? 'unknown';
      return this.wrap([
        {
          review_id: rev.review_id,
          game_id: rev.game_id,
          user_id: rev.user_id,
          username,
          rating: rev.review_star,
          comment: rev.review_content,
          created_at: rev.review_created_at,
        } as unknown as T,
      ]);
    }

    if (
      sql.startsWith(
        'SELECT review_id, game_id, user_id FROM review WHERE game_id = $1 AND review_id = $2',
      )
    ) {
      const [gameId, reviewId] = params as [string, string];
      const rev = this.reviews.find((r) => r.game_id === gameId && r.review_id === reviewId);
      return this.wrap((rev ? [rev] : []) as unknown as T[]);
    }

    if (sql.startsWith('UPDATE review SET review_star = $2, review_content = $3')) {
      const [reviewId, rating, comment] = params as [string, number, string];
      const rev = this.reviews.find((r) => r.review_id === reviewId);
      if (!rev) return this.wrap([] as T[]);
      rev.review_star = rating;
      rev.review_content = comment;
      return this.wrap([
        {
          review_id: rev.review_id,
          rating: rev.review_star,
          comment: rev.review_content,
        } as unknown as T,
      ]);
    }

    if (sql === 'DELETE FROM review WHERE review_id = $1') {
      const [reviewId] = params as [string];
      const idx = this.reviews.findIndex((r) => r.review_id === reviewId);
      if (idx === -1) return { ...this.wrap([] as T[]), rowCount: 0 };
      this.reviews.splice(idx, 1);
      return { ...this.wrap([] as T[]), rowCount: 1 };
    }

    // WISHLIST
    if (sql.includes('FROM wishlist w JOIN game g ON g.game_id = w.game_id')) {
      const [userId] = params as [string];
      const rows = this.wishlists
        .filter((w) => w.user_id === userId)
        .map((w) => {
          const g = this.games.find((x) => x.game_id === w.game_id)!;
          const p = this.publishers.find((x) => x.publisher_id === g.publisher_id)!;
          const cats = this.getCategoriesForGame(g.game_id);
          return {
            game_id: g.game_id,
            title: g.game_title,
            category: cats[0] ?? 'Uncategorized',
            publisher_name: p.publisher_name,
            publisher_country: p.publisher_province,
            price: g.game_price,
            discount_percent: this.getActiveDiscountForGame(g.game_id),
            thumbnail_url: this.getThumbnailForGame(g.game_id),
            added_at: w.wishlist_added_at,
          };
        });
      return this.wrap(rows as unknown as T[]);
    }

    if (sql.includes('FROM wishlist WHERE user_id = $1 AND game_id = $2 UNION ALL')) {
      const [userId, gameId] = params as [string, string];
      const hit =
        this.wishlists.some((w) => w.user_id === userId && w.game_id === gameId) ||
        this.libraries.some((l) => l.user_id === userId && l.game_id === gameId);
      return this.wrap((hit ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (sql.startsWith('INSERT INTO wishlist (wishlist_id, user_id, game_id)')) {
      const [wishlist_id, user_id, game_id] = params as [string, string, string];
      const added_at = '2026-12-22';
      this.wishlists.push({ wishlist_id, user_id, game_id, wishlist_added_at: added_at });
      return this.wrap([{ game_id, added_at } as unknown as T]);
    }

    if (sql === 'DELETE FROM wishlist WHERE user_id = $1 AND game_id = $2') {
      const [userId, gameId] = params as [string, string];
      const idx = this.wishlists.findIndex((w) => w.user_id === userId && w.game_id === gameId);
      if (idx === -1) return { ...this.wrap([] as T[]), rowCount: 0 };
      this.wishlists.splice(idx, 1);
      return { ...this.wrap([] as T[]), rowCount: 1 };
    }

    // ORDERS & CHECKOUT
    if (
      sql.includes('SELECT g.game_id, g.game_title AS title, p.publisher_name, p.publisher_province AS publisher_country') &&
      sql.includes('AS discount_percent FROM game g')
    ) {
      const [gameId] = params as [string];
      const g = this.games.find((x) => x.game_id === gameId);
      if (!g) return this.wrap([] as T[]);
      const p = this.publishers.find((x) => x.publisher_id === g.publisher_id)!;
      const discount_percent = this.getActiveDiscountForGame(g.game_id);
      return this.wrap([
        {
          game_id: g.game_id,
          title: g.game_title,
          publisher_name: p.publisher_name,
          publisher_country: p.publisher_province,
          thumbnail_url: this.getThumbnailForGame(g.game_id),
          price: g.game_price,
          discount_percent,
        } as unknown as T,
      ]);
    }

    if (sql.startsWith('SELECT 1 FROM game_library WHERE user_id = $1 AND game_id = $2')) {
      const [userId, gameId] = params as [string, string];
      const owned = this.libraries.some((l) => l.user_id === userId && l.game_id === gameId);
      return this.wrap((owned ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (sql.includes('FROM payment_method WHERE is_active = TRUE')) {
      const [candidates, rawId] = params as [string[], string];
      const found =
        this.paymentMethods.find((m) => m.is_active && candidates.includes(m.method_name)) ??
        this.paymentMethods.find((m) => m.is_active && m.method_id === rawId);
      return this.wrap((found ? [{ method_id: found.method_id }] : []) as unknown as T[]);
    }

    if (sql.startsWith('INSERT INTO order_table (')) {
      const [order_id, user_id, game_id] = params as [string, string, string, number];
      // Simulate Neon trigger `trg_before_order_insert` (active promo discount + 11% tax)
      const g = this.games.find((x) => x.game_id === game_id);
      const basePrice = g?.game_price ?? 0;
      const discount = this.getActiveDiscountForGame(game_id);
      const discounted =
        basePrice <= 0
          ? 0
          : Math.round((basePrice - (basePrice * discount) / 100) * 100) / 100;
      const triggerTotal =
        basePrice <= 0 ? 0 : Math.round((discounted + discounted * 0.11) * 100) / 100;

      const purchased_at = '2026-12-22 14:30';
      this.orders.push({
        order_id,
        user_id,
        game_id,
        total_amount: triggerTotal,
        order_status: 'Pending',
        ordered_at: purchased_at,
      });
      return this.wrap([{ order_id, amount_paid: triggerTotal, purchased_at } as unknown as T]);
    }

    if (sql.startsWith('INSERT INTO payment (')) {
      const [payment_id, order_id, method_id] = params as [string, string, string];
      this.payments.push({ payment_id, order_id, method_id, payment_status: 'Success' });
      return this.wrap([] as T[]);
    }

    if (sql.startsWith("UPDATE order_table SET order_status = 'Completed'")) {
      const [orderId] = params as [string];
      const o = this.orders.find((x) => x.order_id === orderId);
      if (o) o.order_status = 'Completed';
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('INSERT INTO game_library')) {
      const [library_id, user_id, game_id] = params as [string, string, string];
      if (!this.libraries.some((l) => l.user_id === user_id && l.game_id === game_id)) {
        this.libraries.push({ library_id, user_id, game_id, library_added_at: '2026-12-22' });
      }
      return this.wrap([] as T[]);
    }

    if (
      sql.includes('FROM order_table o JOIN game g ON g.game_id = o.game_id') &&
      sql.includes('WHERE o.user_id = $1 AND o.game_id = $2')
    ) {
      const [userId, gameId] = params as [string, string];
      const matched = this.orders
        .filter((o) => o.user_id === userId && o.game_id === gameId)
        .sort((a, b) => b.ordered_at.localeCompare(a.ordered_at) || b.order_id.localeCompare(a.order_id))[0];
      if (!matched) return this.wrap([] as T[]);
      const g = this.games.find((x) => x.game_id === matched.game_id)!;
      const p = this.publishers.find((x) => x.publisher_id === g.publisher_id)!;
      const u = this.users.find((x) => x.user_id === matched.user_id)!;
      const pay = this.payments.find((x) => x.order_id === matched.order_id);
      const pm = pay ? this.paymentMethods.find((m) => m.method_id === pay.method_id) : null;
      const cats = this.getCategoriesForGame(g.game_id);
      return this.wrap([
        {
          order_id: matched.order_id,
          payment_id: pay?.payment_id ?? null,
          game_id: matched.game_id,
          game_title: g.game_title,
          game_category: cats[0] ?? 'Uncategorized',
          thumbnail_url: this.getThumbnailForGame(g.game_id),
          publisher_id: p.publisher_id,
          publisher_name: p.publisher_name,
          publisher_country: p.publisher_province,
          license_price: g.game_price,
          discount_percent: this.getActiveDiscountForGame(g.game_id),
          amount_paid: matched.total_amount,
          payment_method: pm?.method_name ?? 'Credit Card',
          payment_status:
            matched.order_status === 'Completed'
              ? 'PAID'
              : matched.order_status === 'Cancelled'
                ? 'FAILED'
                : 'PENDING',
          purchased_at: matched.ordered_at,
          paid_at: pay ? matched.ordered_at : null,
          buyer_username: u.username,
          buyer_email: u.user_email,
        } as unknown as T,
      ]);
    }

    if (sql.includes('FROM order_table o JOIN game g ON g.game_id = o.game_id')) {
      const [userId] = params as [string];
      const rows = [...this.orders]
        .filter((o) => o.user_id === userId)
        .sort((a, b) => a.ordered_at.localeCompare(b.ordered_at) || a.order_id.localeCompare(b.order_id))
        .map((o) => {
          const g = this.games.find((x) => x.game_id === o.game_id)!;
          const p = this.publishers.find((x) => x.publisher_id === g.publisher_id)!;
          const pay = this.payments.find((x) => x.order_id === o.order_id);
          const pm = pay ? this.paymentMethods.find((m) => m.method_id === pay.method_id) : null;
          return {
            order_id: o.order_id,
            game_id: o.game_id,
            game_title: g.game_title,
            publisher_name: p.publisher_name,
            thumbnail_url: this.getThumbnailForGame(g.game_id),
            amount_paid: o.total_amount,
            payment_method: pm?.method_name ?? 'Credit Card',
            payment_status:
              o.order_status === 'Completed'
                ? 'PAID'
                : o.order_status === 'Cancelled'
                  ? 'FAILED'
                  : 'PENDING',
            purchased_at: o.ordered_at,
          };
        });
      return this.wrap(rows as unknown as T[]);
    }

    // LIBRARY
    if (
      sql.includes(
        'FROM game_library gl JOIN game g ON g.game_id = gl.game_id JOIN publisher p ON p.publisher_id = g.publisher_id WHERE gl.user_id = $1',
      ) &&
      !sql.includes('AND gl.game_id = $2')
    ) {
      const [userId, searchLike] = params as [string, string | undefined];
      const needle = searchLike ? searchLike.replace(/%/g, '').toLowerCase() : '';
      const rows = this.libraries
        .filter((l) => l.user_id === userId)
        .map((l) => {
          const g = this.games.find((x) => x.game_id === l.game_id)!;
          const p = this.publishers.find((x) => x.publisher_id === g.publisher_id)!;
          const cats = this.getCategoriesForGame(g.game_id);
          return {
            game_id: g.game_id,
            title: g.game_title,
            publisher_name: p.publisher_name,
            publisher_country: p.publisher_province,
            category: cats[0] ?? 'Uncategorized',
            thumbnail_url: this.getThumbnailForGame(g.game_id),
            status: 'Ready',
            purchased_at: l.library_added_at,
          };
        })
        .filter(
          (row) =>
            !needle ||
            row.title.toLowerCase().includes(needle) ||
            row.publisher_name.toLowerCase().includes(needle) ||
            row.category.toLowerCase().includes(needle),
        );
      return this.wrap(rows as unknown as T[]);
    }

    if (sql.includes('WHERE gl.user_id = $1 AND gl.game_id = $2')) {
      const [userId, gameId] = params as [string, string];
      const lib = this.libraries.find((l) => l.user_id === userId && l.game_id === gameId);
      if (!lib) return this.wrap([] as T[]);
      const g = this.games.find((x) => x.game_id === lib.game_id)!;
      const p = this.publishers.find((x) => x.publisher_id === g.publisher_id)!;
      const cats = this.getCategoriesForGame(g.game_id);
      const rev = this.reviews.find((r) => r.game_id === g.game_id && r.user_id === userId);
      return this.wrap([
        {
          game_id: g.game_id,
          title: g.game_title,
          publisher_name: p.publisher_name,
          category: cats[0] ?? 'Uncategorized',
          thumbnail_url: this.getThumbnailForGame(g.game_id),
          purchased_at: lib.library_added_at,
          description: g.game_desc,
          review_id: rev?.review_id ?? null,
          review_rating: rev?.review_star ?? null,
          review_comment: rev?.review_content ?? null,
          os: g.sys.req_os,
          processor: g.sys.req_processor,
          ram: g.sys.req_ram,
          gpu: g.sys.req_gpu,
          storage: g.sys.req_storage,
        } as unknown as T,
      ]);
    }

    // USER PROFILE
    if (
      sql.includes('EXTRACT(YEAR FROM AGE(CURRENT_DATE, user_dob))::int AS computed_age') &&
      sql.startsWith('SELECT')
    ) {
      const [userId] = params as [string];
      const u = this.users.find((x) => x.user_id === userId);
      if (!u) return this.wrap([] as T[]);
      return this.wrap([
        {
          user_id: u.user_id,
          username: u.username,
          user_fullname: u.user_fullname,
          email: u.user_email,
          phone: u.user_phone,
          country: u.user_country,
          gender: u.user_gender,
          date_of_birth: u.user_dob,
          computed_age: this.computeAge(u.user_dob),
          avatar_url: '/assets/images/defaults/default-avatar.png',
          is_verified: u.is_verified,
          member_since: u.user_created_at,
        } as unknown as T,
      ]);
    }

    if (sql.includes('FROM user_table WHERE LOWER(username) = LOWER($1) AND user_id <> $2')) {
      const [username, excludeId] = params as [string, string];
      const taken = this.users.some(
        (u) => u.username.toLowerCase() === username.toLowerCase() && u.user_id !== excludeId,
      );
      return this.wrap((taken ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (sql.startsWith('UPDATE user_table SET username = $2')) {
      const [userId, username, fullName, phone, country, gender, dateOfBirth] = params as [
        string,
        string,
        string,
        string,
        string,
        'M' | 'F',
        string,
      ];
      const u = this.users.find((x) => x.user_id === userId);
      if (!u) return this.wrap([] as T[]);
      u.username = username;
      u.user_fullname = fullName;
      u.user_phone = phone;
      u.user_country = country;
      u.user_gender = gender;
      u.user_dob = dateOfBirth;
      return this.wrap([
        {
          username: u.username,
          computed_age: this.computeAge(u.user_dob),
        } as unknown as T,
      ]);
    }

    // ADMIN
    if (sql === 'SELECT 1 FROM publisher WHERE publisher_id = $1 LIMIT 1') {
      const [pubId] = params as [string];
      const exists = this.publishers.some((p) => p.publisher_id === pubId);
      return this.wrap((exists ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (
      sql.includes(
        'FROM publisher WHERE LOWER(publisher_email) = LOWER($1) OR LOWER(publisher_name) = LOWER($2)',
      )
    ) {
      const [email, name] = params as [string, string];
      const exists = this.publishers.some(
        (p) =>
          p.publisher_email.toLowerCase() === email.toLowerCase() ||
          p.publisher_name.toLowerCase() === name.toLowerCase(),
      );
      return this.wrap((exists ? [{ '?column?': 1 }] : []) as unknown as T[]);
    }

    if (sql.startsWith('INSERT INTO publisher (')) {
      const [publisher_id, publisher_name, publisher_email, publisher_website, publisher_province] =
        params as [string, string, string, string, string];
      this.publishers.push({
        publisher_id,
        publisher_name,
        publisher_email,
        publisher_website,
        publisher_province,
      });
      return this.wrap([{ publisher_id, name: publisher_name } as unknown as T]);
    }

    if (sql.startsWith('INSERT INTO game (')) {
      const [game_id, publisher_id, game_title, game_desc, game_price] = params as [
        string,
        string,
        string,
        string,
        number,
      ];
      this.games.push({
        game_id,
        publisher_id,
        game_title,
        game_desc,
        game_price,
        release_date: '2026-12-22',
        sys: { req_os: '', req_processor: '', req_ram: '', req_gpu: '', req_storage: '' },
      });
      return this.wrap([{ game_id, title: game_title } as unknown as T]);
    }

    if (sql.startsWith('INSERT INTO system_requirement (')) {
      const [, gameId, req_os, req_ram, req_gpu, req_processor, req_storage] = params as [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      const g = this.games.find((x) => x.game_id === gameId);
      if (g) g.sys = { req_os, req_ram, req_gpu, req_processor, req_storage };
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('SELECT category_id FROM category WHERE LOWER(category_name) = LOWER($1)')) {
      const [name] = params as [string];
      const cat = this.categories.find((c) => c.category_name.toLowerCase() === name.toLowerCase());
      return this.wrap((cat ? [{ category_id: cat.category_id }] : []) as unknown as T[]);
    }

    if (sql.startsWith('INSERT INTO category (category_id, category_name)')) {
      const [category_id, category_name] = params as [string, string];
      this.categories.push({ category_id, category_name });
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('INSERT INTO game_category (game_id, category_id)')) {
      const [game_id, category_id] = params as [string, string];
      if (!this.gameCategories.some((gc) => gc.game_id === game_id && gc.category_id === category_id)) {
        this.gameCategories.push({ game_id, category_id });
      }
      return this.wrap([] as T[]);
    }

    if (sql === 'DELETE FROM game_category WHERE game_id = $1') {
      const [gameId] = params as [string];
      for (let i = this.gameCategories.length - 1; i >= 0; i -= 1) {
        if (this.gameCategories[i]?.game_id === gameId) {
          this.gameCategories.splice(i, 1);
        }
      }
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('UPDATE game SET')) {
      const gameId = params[params.length - 1] as string;
      const g = this.games.find((x) => x.game_id === gameId);
      if (g && sql.includes('game_price =')) {
        const priceParam = params.find((p) => typeof p === 'number');
        if (typeof priceParam === 'number') g.game_price = priceParam;
      }
      return this.wrap([] as T[]);
    }

    if (sql.startsWith('UPDATE system_requirement SET')) {
      return this.wrap([] as T[]);
    }

    if (sql === 'DELETE FROM game WHERE game_id = $1') {
      const [gameId] = params as [string];
      const idx = this.games.findIndex((g) => g.game_id === gameId);
      if (idx === -1) return { ...this.wrap([] as T[]), rowCount: 0 };
      this.games.splice(idx, 1);
      return { ...this.wrap([] as T[]), rowCount: 1 };
    }

    throw new Error(`Unhandled SQL in test mock: ${sql}`);
  }
}

export class TestServerHelper {
  public readonly db: InMemoryDatabaseMock;
  private server: Server | null = null;
  private baseUrl = '';

  public constructor() {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '5001';
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/sunib_test';
    process.env.JWT_SECRET = 'test-secret-key-at-least-32-characters-long';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.SMTP_HOST = '';
    process.env.SMTP_USER = '';
    process.env.SMTP_PASS = '';
<<<<<<< HEAD
=======
    process.env.AWS_ENDPOINT_URL_S3 = '';
    process.env.AWS_ACCESS_KEY_ID = '';
    process.env.AWS_SECRET_ACCESS_KEY = '';
    process.env.AWS_REGION = '';
    process.env.S3_BUCKET_NAME = '';
>>>>>>> upstream/main

    this.db = new InMemoryDatabaseMock();
  }

  public async start(): Promise<void> {
    const { DatabaseConfig } = await import('../../src/config/database.js');
    const { ServerApp } = await import('../../src/index.js');

    const dbConfig = DatabaseConfig.getInstance();
    dbConfig.query = <T extends QueryResultRow = QueryResultRow>(
      text: string,
      params: readonly unknown[] = [],
    ): Promise<QueryResult<T>> => this.db.execute<T>(text, params);

    dbConfig.checkConnection = async (): Promise<boolean> => this.db.isDatabaseHealthy;

    dbConfig.getClient = async (): Promise<PoolClient> =>
      ({
        query: <T extends QueryResultRow = QueryResultRow>(
          text: string,
          params: readonly unknown[] = [],
        ) => this.db.execute<T>(text, params),
        release: () => undefined,
      }) as unknown as PoolClient;

    const app = new ServerApp().getApp();
    this.server = await new Promise<Server>((resolve) => {
      const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    });
    const addr = this.server.address() as AddressInfo;
    this.baseUrl = `http://127.0.0.1:${addr.port}`;
  }

  public async stop(): Promise<void> {
    if (!this.server) return;
    await new Promise<void>((resolve) => {
      this.server?.close(() => resolve());
    });
    this.server = null;
  }

  public async request(
    path: string,
    options: {
      method?: string;
      token?: string;
      body?: unknown;
      headers?: Record<string, string>;
    } = {},
  ): Promise<HttpResponse> {
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.token) {
      headers.Authorization = `Bearer ${options.token}`;
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
    const json = (await res.json()) as Record<string, unknown>;
    return { status: res.status, json };
  }

  public async loginUnverified(identifier: string, password: string): Promise<string> {
    const res = await this.request('/api/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    if (res.status !== 200) {
      throw new Error(`Test login failed for ${identifier}: ${JSON.stringify(res.json)}`);
    }
    return (res.json.data as { accessToken: string }).accessToken;
  }

  public async login(identifier: string, password: string): Promise<string> {
    const res = await this.request('/api/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    if (res.status !== 200) {
      throw new Error(`Test login failed for ${identifier}: ${JSON.stringify(res.json)}`);
    }
    const data = res.json.data as {
      accessToken: string;
      user: { email: string };
    };
    const latestOtp = [...this.db.verifications]
      .filter((v) => v.email.toLowerCase() === data.user.email.toLowerCase() && !v.is_used)
      .sort((a, b) => b.verification_id - a.verification_id)[0];

    if (latestOtp) {
      const verifyRes = await this.request('/api/auth/verify-email', {
        method: 'POST',
        token: data.accessToken,
        body: { email: data.user.email, code: latestOtp.code },
      });
      if (verifyRes.status !== 200) {
        throw new Error(`Test 2FA verify failed for ${identifier}: ${JSON.stringify(verifyRes.json)}`);
      }
    }

    return data.accessToken;
  }

  public async loginAsUser(): Promise<string> {
    return this.login('johndoe', 'password123');
  }

  public async loginAsSecondUser(): Promise<string> {
    return this.login('janesmith', 'password123');
  }

  public async loginAsAdmin(): Promise<string> {
    return this.login('admin@sunib.ac.id', 'admin123');
  }
}
