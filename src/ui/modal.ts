let modalElement: HTMLDivElement | null = null

export function openModal(...el: HTMLElement[]) {
    modalElement = document.createElement("div")

    modalElement.classList.add("absolute", "w-screen", "h-screen", "bg-[#fffa]", "z-102", "flex", "items-center", "justify-center", "top-0", "left-0")

    const modalContainer = document.createElement("div") 
    modalContainer.classList.add("w-8/10", "max-w-120", "p-8", "bg-white", "border-2", "rounded-xl")
    modalContainer.append(...el)

    modalElement.appendChild(modalContainer)

    modalElement.addEventListener("click", (e) => e.target == modalElement && closeModal())

    document.querySelector("#app")?.appendChild(modalElement)
}

export function closeModal() {
    modalElement?.remove()
}