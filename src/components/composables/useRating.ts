import type { Review } from "@/interfaces/review";

export function useRating(reviews: Review[]): number {
    if(reviews.length === 0) return 0;

    const sum = reviews.reduce((acc, review) => acc + review.evualation, 0);
    return sum / reviews.length;

}