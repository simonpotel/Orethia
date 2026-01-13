// acteur représentant une entité dans le monde
// gère le chargement du modèle glb et l'interpolation de mouvement

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "glTFRuntimeAsset.h"
#include "Network/MessageTypes.h"
#include "EntityActor.generated.h"

// constantes d'interpolation 
namespace EntityInterpolation
{
	constexpr float LERP_FACTOR = 0.15f;
	constexpr float SNAP_THRESHOLD_SQ = 0.01f;
}

UCLASS()
class PROJECT_API AEntityActor : public AActor
{
	GENERATED_BODY()
	
public:	
	AEntityActor();

	// initialisation avec état complet
	void Initialize(const FEntityState& State);
	
	// mise à jour de la cible (position, rotation, modèle)
	void UpdateTarget(const FEntityState& State);
	
	// mise à jour du mouvement avec interpolation
	void UpdateMove(const FPacketEntityMove& Move);

	// joue une animation par index
	void UpdateAnimation(int32 AnimId);

protected:
	virtual void Tick(float DeltaTime) override;

private:
	// composant racine (scene component) pour découpler le mesh de l'acteur
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Components", meta = (AllowPrivateAccess = "true"))
	USceneComponent* SceneRoot;

	// composant mesh (statique)
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Components", meta = (AllowPrivateAccess = "true"))
	UStaticMeshComponent* MeshComponent;

	// composant mesh (squelettique pour anims)
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Components", meta = (AllowPrivateAccess = "true"))
	USkeletalMeshComponent* SkeletalMeshComponent;

	// Animations chargées
	UPROPERTY()
	TArray<UAnimSequence*> Animations;
	
	// Asset glTF runtime conservé pour charger les anims
	UPROPERTY()
	UglTFRuntimeAsset* CurrentAsset;

	// état d'interpolation
	FVector CurrentPos;           // position interpolée actuelle
	FVector TargetPos;            // position cible
	FRotator TargetRot;           // rotation cible
	FVector Destination;          // destination finale
	FVector Velocity;             // vélocité pour dead reckoning
	bool bArrived = true;         // arrivé à destination?
	
	// dernière destination connue (pour détecter les changements)
	FVector LastDestination;
	
	// modèle
	FString CurrentModelPath;

	// chargement du modèle glb
	void LoadMesh(const FString& Path);
};
