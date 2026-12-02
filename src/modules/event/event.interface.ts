export interface ICreateEvent {
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  price: number;
}

// * every field is optional on update
export interface IUpdateEvent {
  title?: string;
  description?: string;
  category?: string;
  date?: Date;
  location?: string;
  total_seats?: number;
  price?: number;
}
