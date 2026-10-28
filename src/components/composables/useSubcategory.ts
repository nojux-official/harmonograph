
import type { Subcategory } from '@/interfaces/subcategory';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';


export async function useSubcategory(id: string) {
    const subcategory = ref<Subcategory | null>(null);
    const error = ref<string | null>(null);

    const filters: string[] = [];
    if (id) {
        filters.push(`id="${id}"`);
    }
       

    const filterString = filters.join(' %26%26 ');

    const params = {
        filter: filterString
    };

    try {
        const tempData = (await getCollection('sub_categories', params)).data;
        if(tempData.items.length === 0) {
            const errorMessage = `404`;
            error.value = errorMessage;
            return {subcategory, error};
        }

        subcategory.value = tempData.items[0] as Subcategory;
    }
    catch (err) {
        error.value = `Failed to fetch subcategory: ${err}`;
        return {subcategory, error};
    }

    return {subcategory, error}
}
