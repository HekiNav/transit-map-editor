import { openModal } from "./modal";
import { type KeysOfValue } from "../util/types"

export interface BaseSettingItem<T extends string> {
    type: T
}

export interface InputSettingItem<T extends string, E, O extends { [key: string]: any }> extends BaseSettingItem<T> {
    key: KeysOfValue<O, E>,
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
                checkboxContainer.classList.add("w-full", "flex", "flex-row", "items-center", "justify-between")

                const checkboxLabel = document.createElement("label")
                checkboxLabel.textContent = item.label

                const checkboxOuter = document.createElement("div")
                checkboxOuter.classList.add("relative", "h-4", "w-4")

                const checkbox = document.createElement("input")
                checkbox.type = "checkbox"
                checkbox.checked = object[item.key] as boolean
                checkbox.classList.add("absolute", "w-4!", "h-4", "bg-white", "appearance-none", "border-2", "rounded", "checked:bg-sky-500")
                checkbox.addEventListener("change", () => {
                    // @ts-expect-error idk
                    object[item.key] = checkbox.checked
                    onChange()
                })
                checkboxOuter.appendChild(checkbox)

                checkboxContainer.append(checkboxLabel, checkboxOuter)

                return checkboxContainer
            case "range":
                const rangeContainer = document.createElement("div")
                return rangeContainer
        }
    }
}