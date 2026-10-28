import type { Subcategory } from '@/interfaces/subcategory';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';

export async function useSubcategories(categoryId: string) {
    const data = ref([] as Subcategory[]);
    const error = ref<string | null>(null);

    const params = { filter: `(category_id="${categoryId}")` };

    try {
        const products = await getCollection('sub_categories', params);
        data.value = products.data.items as Subcategory[];
    } catch (err) {
        console.error('Error fetching subcategories:', err);
        error.value = `Failed to fetch subcategories: ${err}`;
    }
    return { data, error };
}