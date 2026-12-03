import { openModal } from "./modal";
import {type KeysMatching} from "../util/types"

export interface BaseSettingItem<T extends string> {
    type: T
}

export interface InputSettingItem<T extends string, E, O extends Object> extends BaseSettingItem<T> {
    key: KeysMatching<O, E>,
    label: string
}

export interface CheckboxSettingItem<O extends object> extends InputSettingItem<"checkbox", boolean, O> {

}

export interface RangeSettingItem<O extends object> extends InputSettingItem<"range", number, O> {
    min: number
    max: number
    step: number
    scale: "linear" | "logarithmic"
}

export type AnySettingItem<O extends object> = CheckboxSettingItem<O> | RangeSettingItem<O>

export function openSettings<O extends object>(title: string, items: AnySettingItem<O>[], object: O, onChange: () => void) {
    const header = document.createElement("h1")
    header.classList.add("text-xl", "font-bold")
    header.textContent = title
    openModal(header, ...items.map(e => parseItem(e, object, onChange)))

    function parseItem<O extends object>(item: AnySettingItem<O>, object: O, onChange: () => void) {
        switch (item.type) {
            case "checkbox":
                const checkboxContainer = document.createElement("div")
                
                return checkboxContainer
            case "range":
                const rangeContainer = document.createElement("div")
                return rangeContainer
        }
    }
}