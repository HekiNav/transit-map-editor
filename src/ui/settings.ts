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
    scale: "linear" | "logarithmic" | "percent"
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
                rangeContainer.classList.add("w-full", "flex", "flex-row", "items-center", "justify-between")

                const rangeLabel = document.createElement("label")
                rangeLabel.textContent = item.label

                const rangeOuter = document.createElement("div")
                rangeOuter.classList.add("w-65!", "flex", "flex-row", "items-center")

                const rangeValue = document.createElement("span")
                rangeValue.classList.add("w-15", "text-center")
                rangeValue.textContent = String(Math.floor((object[item.key] as number) * (item.scale == "percent" ? 100 : 1))) + (item.scale == "percent" ? "%" : "")

                const range = document.createElement("input")
                range.type = "range"
                range.value = String((object[item.key] as number) * (item.scale == "percent" ? 100 : 1))
                range.min = String(item.min)
                range.max = String(item.max)
                range.step = String(item.step)
                range.classList.add()
                range.addEventListener("change", () => {
                    // @ts-expect-error idk
                    object[item.key] = Number(range.value) / (item.scale == "percent" ? 100 : 1)
                    rangeValue.textContent = Math.floor(Number(range.value)) + (item.scale == "percent" ? "%" : "")
                    onChange()
                })
                range.addEventListener("input", () => {
                    rangeValue.textContent = Math.floor(Number(range.value)) + (item.scale == "percent" ? "%" : "")
                })
                rangeOuter.append(rangeValue, range)



                rangeContainer.append(rangeLabel, rangeOuter)
                return rangeContainer
        }
    }
}