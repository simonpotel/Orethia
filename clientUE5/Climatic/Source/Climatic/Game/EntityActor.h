// acteur représentant une entité dans le monde
// gère le chargement du modèle glb et l'interpolation de mouvement

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Network/MessageTypes.h"
#include "EntityActor.generated.h"

// constantes d'interpolation 
namespace EntityInterpolation
{
	constexpr float LERP_FACTOR = 0.15f;
	constexpr float SNAP_THRESHOLD_SQ = 0.01f;
}

UCLASS()
class CLIMATIC_API AEntityActor : public AActor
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

protected:
	virtual void Tick(float DeltaTime) override;

private:
	// composant mesh
	UPROPERTY(VisibleAnywhere)
	UStaticMeshComponent* MeshComponent;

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
