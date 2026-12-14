export interface Me {
  id: number;
  firstName: string;
  isAdmin: boolean;
}

export interface Category {
  id: number;
  name: string;
  sort: number;
  isHidden: boolean;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  photoUrl: string | null;
  price: number;
  isAvailable: boolean;
  isHidden: boolean;
  sort: number;
}

export interface MenuResponse {
  categories: Category[];
  items: MenuItem[];
}
