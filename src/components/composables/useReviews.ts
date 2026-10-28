import type { Review } from '@/interfaces/review';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';


export async function useReviews(product_id: string, page: number, perPage: number) {
    const reviews = ref<Review[]>([]);
    const pageRef = ref<number>(page);
    const perPageRef = ref<number>(perPage);
    const totalPagesRef = ref<number>(0);
    const error = ref<string | null>(null);

    const filters: string[] = [];
    if (product_id) {
        filters.push(`product_id="${product_id}"`);
    }
    
    const filterString = filters.join('');

    const params = {
        expand: 'user_id',
        filter: filterString,
        perPage: perPageRef.value,
        page: pageRef.value
    };

    let tempData: any;
    try {
        tempData = (await getCollection('reviews', params)).data;

        reviews.value = tempData.items as Review[];
        totalPagesRef.value = tempData.totalPages;
    }
    catch (err) {
        error.value = `Failed to fetch reviews: ${err}`;
        return {reviews, pageRef, perPageRef, totalPagesRef, error};
    }

    return {reviews, pageRef, perPageRef, totalPagesRef, error};
}
